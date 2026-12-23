import ExpoModulesCore
import Foundation
import HealthKit

public final class PlusUltraHealthModule: Module {
  private let store = HKHealthStore()

  public func definition() -> ModuleDefinition {
    Name("PlusUltraHealth")

    AsyncFunction("authorize") { () async -> String in
      guard HKHealthStore.isHealthDataAvailable() else { return "unavailable" }
      let type = HKObjectType.workoutType()
      do {
        try await self.store.requestAuthorization(toShare: [type], read: [])
      } catch {
        // A re-signed app may lack the entitlement even when the module is linked.
        let failure = error as NSError
        if failure.localizedDescription.localizedCaseInsensitiveContains("entitlement")
          || (failure.domain == NSOSStatusErrorDomain && failure.code == -34018) {
          return "signature"
        }
        return "error"
      }
      switch self.store.authorizationStatus(for: type) {
      case .sharingAuthorized: return "authorized"
      case .sharingDenied: return "denied"
      default: return "error"
      }
    }

    AsyncFunction("save") { (id: String, start: Double, end: Double) async throws -> Bool in
      guard HKHealthStore.isHealthDataAvailable(), !id.isEmpty,
        start.isFinite, end.isFinite, start > 0, start < end,
        self.store.authorizationStatus(for: HKObjectType.workoutType()) == .sharingAuthorized
      else { return false }
      let configuration = HKWorkoutConfiguration()
      configuration.activityType = .traditionalStrengthTraining
      configuration.locationType = .unknown
      let builder = HKWorkoutBuilder(healthStore: self.store, configuration: configuration, device: nil)
      do {
        try await builder.beginCollection(at: Date(timeIntervalSince1970: start))
        try await builder.addMetadata([
          HKMetadataKeySyncIdentifier: "PlusUltra." + id,
          HKMetadataKeySyncVersion: 1
        ])
        try await builder.endCollection(at: Date(timeIntervalSince1970: end))
        return try await builder.finishWorkout() != nil
      } catch {
        builder.discardWorkout()
        throw error
      }
    }
  }
}

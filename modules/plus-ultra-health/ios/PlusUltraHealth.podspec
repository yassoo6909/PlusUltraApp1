Pod::Spec.new do |s|
  s.name = 'PlusUltraHealth'
  s.version = '1.0.0'
  s.summary = 'PlusUltra HealthKit workout writer'
  s.author = 'PlusUltra'
  s.homepage = 'https://developer.apple.com/healthkit/'
  s.license = 'Private'
  s.platform = :ios, '16.4'
  s.source = { :path => '.' }
  s.source_files = '*.swift'
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'HealthKit'
  s.swift_version = '5.9'
  s.static_framework = true
end

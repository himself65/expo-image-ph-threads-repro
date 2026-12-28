Pod::Spec.new do |s|
  s.name = 'PoolProbe'
  s.version = '1.0.0'
  s.summary = 'Measures how long new work waits for a thread of the shared pool'
  s.author = ''
  s.homepage = 'https://example.com'
  s.platforms = { :ios => '16.4' }
  s.source = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end

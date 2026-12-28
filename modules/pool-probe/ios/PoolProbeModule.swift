import ExpoModulesCore

/// Submits an empty block to the global queue every 10 ms from its own thread
/// and records the longest time one waited before it ran.
public final class PoolProbeModule: Module {
  private let lock = NSLock()
  private var longestWait = 0.0
  private var mostThreads = 0
  private var running = false

  public func definition() -> ModuleDefinition {
    Name("PoolProbe")

    Function("start") {
      self.lock.withLock {
        self.longestWait = 0
        self.mostThreads = 0
        self.running = true
      }
      Thread.detachNewThread { self.probe() }
    }

    Function("stop") { () -> [String: Double] in
      self.lock.withLock {
        self.running = false
        return ["longestWaitMs": self.longestWait, "mostThreads": Double(self.mostThreads)]
      }
    }
  }

  private func probe() {
    while lock.withLock({ running }) {
      let sent = DispatchTime.now().uptimeNanoseconds
      DispatchQueue.global(qos: .userInitiated).async {
        let waited = Double(DispatchTime.now().uptimeNanoseconds - sent) / 1_000_000
        self.lock.withLock { self.longestWait = max(self.longestWait, waited) }
      }
      let threads = Self.threadCount()
      lock.withLock { mostThreads = max(mostThreads, threads) }
      Thread.sleep(forTimeInterval: 0.01)
    }
  }

  private static func threadCount() -> Int {
    var list: thread_act_array_t?
    var count: mach_msg_type_number_t = 0
    guard task_threads(mach_task_self_, &list, &count) == KERN_SUCCESS, let list else { return 0 }
    for i in 0..<Int(count) { mach_port_deallocate(mach_task_self_, list[i]) }
    vm_deallocate(mach_task_self_, vm_address_t(UInt(bitPattern: list)), vm_size_t(Int(count) * MemoryLayout<thread_t>.stride))
    return Int(count)
  }
}

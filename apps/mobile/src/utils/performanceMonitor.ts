/**
 * 性能监控工具
 * 用于测量和报告启动性能
 */

class PerformanceMonitor {
  private startTime: number = Date.now();
  private metrics: Map<string, number> = new Map();

  mark(name: string) {
    const time = Date.now() - this.startTime;
    this.metrics.set(name, time);
  }

  getMetrics() {
    return Object.fromEntries(this.metrics);
  }

  report() {
    this.metrics.forEach((time, name) => {
    });

    const totalTime = Date.now() - this.startTime;

    if (totalTime < 2000) {
    } else {
    }

    return totalTime;
  }
}

export const perfMonitor = new PerformanceMonitor();

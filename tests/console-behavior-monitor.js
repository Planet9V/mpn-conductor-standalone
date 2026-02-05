/**
 * Console Behavior Monitor
 * Run this in browser DevTools console to capture all logs during E2E testing
 */

(function initializeConsoleBehaviorMonitor() {
  const monitor = {
    logs: [],
    errors: [],
    warnings: [],
    networkRequests: [],
    startTime: Date.now(),

    // Capture console.log
    originalLog: console.log,
    originalError: console.error,
    originalWarn: console.warn,

    // Initialize monitoring
    start() {
      console.log(
        '%c🔍 Console Behavior Monitor Started',
        'background: #2196F3; color: white; padding: 4px 8px; border-radius: 4px;'
      );
      console.log('Capturing all logs, errors, warnings, and network requests...');

      // Override console methods
      console.log = (...args) => {
        this.logs.push({
          timestamp: Date.now() - this.startTime,
          type: 'log',
          message: args.map(arg => this.stringify(arg)).join(' '),
          stack: new Error().stack,
        });
        this.originalLog.apply(console, args);
      };

      console.error = (...args) => {
        this.errors.push({
          timestamp: Date.now() - this.startTime,
          type: 'error',
          message: args.map(arg => this.stringify(arg)).join(' '),
          stack: new Error().stack,
        });
        this.originalError.apply(console, args);
      };

      console.warn = (...args) => {
        this.warnings.push({
          timestamp: Date.now() - this.startTime,
          type: 'warning',
          message: args.map(arg => this.stringify(arg)).join(' '),
          stack: new Error().stack,
        });
        this.originalWarn.apply(console, args);
      };

      // Monitor fetch requests
      this.monitorFetch();

      // Monitor XMLHttpRequest
      this.monitorXHR();

      // Monitor unhandled promise rejections
      window.addEventListener('unhandledrejection', event => {
        this.errors.push({
          timestamp: Date.now() - this.startTime,
          type: 'unhandledRejection',
          message: event.reason?.message || event.reason,
          stack: event.reason?.stack || '',
        });
      });

      // Monitor React errors (if React DevTools available)
      this.monitorReact();
    },

    // Stop monitoring and generate report
    stop() {
      console.log = this.originalLog;
      console.error = this.originalError;
      console.warn = this.originalWarn;

      console.log(
        '%c📊 Console Behavior Monitor Stopped',
        'background: #4CAF50; color: white; padding: 4px 8px; border-radius: 4px;'
      );

      return this.generateReport();
    },

    // Generate comprehensive report
    generateReport() {
      const report = {
        summary: {
          totalLogs: this.logs.length,
          totalErrors: this.errors.length,
          totalWarnings: this.warnings.length,
          totalNetworkRequests: this.networkRequests.length,
          duration: Date.now() - this.startTime,
        },
        logs: this.logs,
        errors: this.errors,
        warnings: this.warnings,
        networkRequests: this.networkRequests,
        criticalIssues: this.identifyCriticalIssues(),
      };

      console.log('📋 Test Report:', report);
      console.log('\n📥 Download report:');
      this.downloadReport(report);

      return report;
    },

    // Identify critical issues
    identifyCriticalIssues() {
      const issues = [];

      // Check for 404 errors
      const notFoundRequests = this.networkRequests.filter(
        req => req.status === 404
      );
      if (notFoundRequests.length > 0) {
        issues.push({
          severity: 'CRITICAL',
          type: 'Missing Endpoints',
          count: notFoundRequests.length,
          details: notFoundRequests.map(req => req.url),
        });
      }

      // Check for 500 errors
      const serverErrors = this.networkRequests.filter(
        req => req.status >= 500
      );
      if (serverErrors.length > 0) {
        issues.push({
          severity: 'CRITICAL',
          type: 'Server Errors',
          count: serverErrors.length,
          details: serverErrors.map(req => ({
            url: req.url,
            status: req.status,
            error: req.error,
          })),
        });
      }

      // Check for unhandled promise rejections
      const rejections = this.errors.filter(
        err => err.type === 'unhandledRejection'
      );
      if (rejections.length > 0) {
        issues.push({
          severity: 'HIGH',
          type: 'Unhandled Promise Rejections',
          count: rejections.length,
          details: rejections.map(err => err.message),
        });
      }

      // Check for console errors
      const consoleErrors = this.errors.filter(err => err.type === 'error');
      if (consoleErrors.length > 0) {
        issues.push({
          severity: 'MEDIUM',
          type: 'Console Errors',
          count: consoleErrors.length,
          details: consoleErrors.map(err => err.message),
        });
      }

      // Check for warnings
      if (this.warnings.length > 5) {
        issues.push({
          severity: 'LOW',
          type: 'Excessive Warnings',
          count: this.warnings.length,
          details: this.warnings.slice(0, 5).map(warn => warn.message),
        });
      }

      return issues;
    },

    // Monitor fetch requests
    monitorFetch() {
      const originalFetch = window.fetch;
      window.fetch = async (...args) => {
        const startTime = Date.now();
        const url = typeof args[0] === 'string' ? args[0] : args[0].url;
        const method = args[1]?.method || 'GET';

        try {
          const response = await originalFetch(...args);
          const duration = Date.now() - startTime;

          this.networkRequests.push({
            timestamp: Date.now() - this.startTime,
            type: 'fetch',
            url,
            method,
            status: response.status,
            statusText: response.statusText,
            duration,
            success: response.ok,
          });

          return response;
        } catch (error) {
          const duration = Date.now() - startTime;

          this.networkRequests.push({
            timestamp: Date.now() - this.startTime,
            type: 'fetch',
            url,
            method,
            status: 0,
            error: error.message,
            duration,
            success: false,
          });

          throw error;
        }
      };
    },

    // Monitor XMLHttpRequest
    monitorXHR() {
      const originalOpen = XMLHttpRequest.prototype.open;
      const originalSend = XMLHttpRequest.prototype.send;

      XMLHttpRequest.prototype.open = function (method, url, ...rest) {
        this._monitorData = { method, url, startTime: Date.now() };
        return originalOpen.apply(this, [method, url, ...rest]);
      };

      XMLHttpRequest.prototype.send = function (...args) {
        this.addEventListener('load', () => {
          if (this._monitorData) {
            const duration = Date.now() - this._monitorData.startTime;
            monitor.networkRequests.push({
              timestamp: Date.now() - monitor.startTime,
              type: 'xhr',
              url: this._monitorData.url,
              method: this._monitorData.method,
              status: this.status,
              statusText: this.statusText,
              duration,
              success: this.status >= 200 && this.status < 300,
            });
          }
        });

        this.addEventListener('error', () => {
          if (this._monitorData) {
            const duration = Date.now() - this._monitorData.startTime;
            monitor.networkRequests.push({
              timestamp: Date.now() - monitor.startTime,
              type: 'xhr',
              url: this._monitorData.url,
              method: this._monitorData.method,
              status: 0,
              error: 'Network Error',
              duration,
              success: false,
            });
          }
        });

        return originalSend.apply(this, args);
      };
    },

    // Monitor React errors
    monitorReact() {
      if (window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
        const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
        const originalOnCommitFiberRoot = hook.onCommitFiberRoot;

        hook.onCommitFiberRoot = (id, root, ...args) => {
          // Check for React errors
          if (root.current?.memoizedState?.errors) {
            this.errors.push({
              timestamp: Date.now() - this.startTime,
              type: 'react',
              message: 'React component error detected',
              details: root.current.memoizedState.errors,
            });
          }

          return originalOnCommitFiberRoot(id, root, ...args);
        };
      }
    },

    // Stringify objects for logging
    stringify(obj) {
      if (typeof obj === 'string') return obj;
      if (typeof obj === 'number' || typeof obj === 'boolean') return String(obj);
      if (obj instanceof Error) return obj.stack || obj.message;
      try {
        return JSON.stringify(obj, null, 2);
      } catch {
        return String(obj);
      }
    },

    // Download report as JSON
    downloadReport(report) {
      const blob = new Blob([JSON.stringify(report, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `e2e-test-report-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      console.log('✅ Report downloaded');
    },

    // Export as CSV
    exportAsCSV() {
      const csv = this.convertToCSV(this.networkRequests);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `network-requests-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      console.log('✅ CSV exported');
    },

    convertToCSV(data) {
      const headers = Object.keys(data[0] || {}).join(',');
      const rows = data.map(row =>
        Object.values(row)
          .map(val => `"${String(val).replace(/"/g, '""')}"`)
          .join(',')
      );
      return [headers, ...rows].join('\n');
    },
  };

  // Expose globally
  window.testMonitor = monitor;

  // Auto-start
  monitor.start();

  console.log(
    '%cUsage:',
    'font-weight: bold; font-size: 14px; color: #2196F3;'
  );
  console.log('  testMonitor.stop()        - Stop monitoring and get report');
  console.log('  testMonitor.logs          - View captured logs');
  console.log('  testMonitor.errors        - View captured errors');
  console.log('  testMonitor.warnings      - View captured warnings');
  console.log('  testMonitor.networkRequests - View network activity');
  console.log('  testMonitor.exportAsCSV() - Export network requests as CSV');

  return monitor;
})();

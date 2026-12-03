import { requireOptionalNativeModule } from 'expo';

export interface WatcherStatus {
  enabled: boolean;
  mode: string;
  lastCheck: number;
  lastCheckText: string;
  lastResult: string;
  exactAlarms: boolean;
  batteryUnrestricted: boolean;
}

export interface WatcherConfig {
  serverUrl?: string;
  enabled?: boolean;
  notifyNew?: boolean;
  pendingOnly?: boolean;
  notifyStatus?: boolean;
  mode?: 'instant' | 'saver';
}

interface RequestWatcherNative {
  configure(config: WatcherConfig): void;
  resetState(): void;
  resetStatusState(): void;
  checkNow(): Promise<string>;
  getStatus(): WatcherStatus;
  openBatterySettings(): void;
  openExactAlarmSettings(): void;
}

/** Native Android checker; null on iOS/TV builds where it isn't available. */
const RequestWatcher =
  requireOptionalNativeModule<RequestWatcherNative>('RequestWatcher');

export default RequestWatcher;

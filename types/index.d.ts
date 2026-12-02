/**
 * MCT Main Entry Point - TypeScript Declarations
 * Global declarations for the application
 */

import { StoreState, StoreAPI } from './store';
import { JalaliUtils } from './calendar';
import { UIUtils } from './ui';

/** Global window extensions */
declare global {
  interface Window {
    /** Jalali calendar utilities */
    Jalali: JalaliUtils;
    /** Data store API */
    Store: StoreAPI;
    /** Store state getter */
    currentUser: () => { id: string; name: string; role: string } | null;
    /** Navigation */
    route: string;
    /** UI state */
    UI: {
      callOnly: boolean;
      doneTab: boolean;
      filter: string;
      repFull: boolean;
      feeTab: number;
      loading: boolean;
    };
    /** Timers */
    _cdTimer: ReturnType<typeof setInterval> | null;
    _t: ReturnType<typeof setInterval> | null;
    _tick: (() => void) | null;
    _batchMode: boolean;
    _mctSettingsOpenGroup: string | null;
    /** Hardware audio context */
    AC: AudioContext | null;
    /** Voice recording state */
    _hwA: string | null;
    _voice: string | null;
    _photo: string | null;
    /** Debounced list filter */
    debouncedListFilter: (value: string) => void;
    /** Navigation history */
    history: History & { state: { route: string } | null };
  }
}

/** Global functions */
declare function go(route: string): void;
declare function render(): void;
declare function renderEntry(): void;
declare function pushState(): void;
declare function resetUI(): void;
declare function setSel(key: string): void;
declare function setDoneTab(v: boolean): void;
declare function setFeeTab(v: number): void;
declare function setAtt(key: string, mid: string, ph: string, status: string): void;
declare function feeStatus(key: string, mid: string, status: string): void;
declare function restoreAtt(key: string, mid: string, ph: string): void;
declare function restoreFee(key: string, mid: string): void;
declare function allPresent(): void;
declare function openEntry(): void;
declare function exitEntry(): void;
declare function toggleEntryFilter(): void;
declare function memberForm(id?: string): void;
declare function delMember(id: string): void;
declare function backup(): void;
declare function shareBackup(): void;
declare function restore(data: string): void;
declare function wipeAll(): void;
declare function exportCSV(type: string, key: string): void;
declare function printAttendReport(): void;
declare function reportRoundToHami(round: number): void;
declare function reportFeesToHami(): void;
declare function humanHamiSummary(): void;
declare function weeklyDigest(): void;
declare function shareStoryCard(): void;
declare function attendRemindWA(): void;
declare function remindUnpaidWA(): void;
declare function openReportPanel(kind: string): void;
declare function openCalendarSettings(): void;
declare function showReport(round: number): void;
declare function showDoorChecklist(): void;
declare function showBigAlert(minutes: number): void;
declare function beep(n: number): void;
declare function toast(msg: string): void;
declare function celebrate(msg: string): void;
declare function haptic(ms?: number): void;
declare function copyTxt(text: string): Promise<void>;
declare function shareTxt(text: string): Promise<void>;
declare function playAud(src: string): void;
declare function audBtn(src: string, label?: string): string;
declare function recordVoice(cb: (result: string | null) => void, cur?: string | null): void;
declare function navBadges(): { attend: number; fees: number };
declare function myPendingCount(): { attend: number; fee: number };
declare function pendingHomeworkCount(): number;
declare function pendingTasksCount(): number;
declare function nextClass(): { date: JalaliDate; c: ClassSchedule; t: Date } | null;
declare function sessionSel(): string;
declare function curKey(): string;
declare function curFeeKey(): string;
declare function validSessionKey(key: string): boolean;
declare function validPhone(phone: string): boolean;
declare function canonicalPhone(phone: string): string;
declare function firstNameOf(member: { name: string }): string;
declare function lastNameOf(member: { name: string }): string;
declare function datePick(current: JalaliDate | null, callback: (date: JalaliDate) => void): void;
declare function pickBirth(): void;
declare function pickHWDate(): void;
declare function saveHW(): void;
declare function delHW(id: string): void;
declare function copyHW(id: string): void;
declare function hwEdit(id: string): void;
declare function addTask(): void;
declare function delTask(id: string): void;
declare function toggleTaskDone(id: string): void;
declare function setTaskAssignee(id: string, mid: string): void;
declare function autoSplitSessionTasks(): void;
declare function clearDoneTasks(): void;
declare function requirePerm(permission: string, message: string): boolean;
declare function can(feature: string): boolean;
declare function currentUser(): { id: string; name: string; role: string } | null;
declare function smartSortMembers(members: Array<{ id: string; name: string }>, context: string): Array<{ id: string; name: string }>;
declare function applyListFilter(members: Array<{ id: string; name: string }>, context: string): Array<{ id: string; name: string }>;
declare function filterMembersForMe(members: Array<{ id: string; name: string }>, context: string): Array<{ id: string; name: string }>;
declare function feeDeadlineInfo(): { key: string; text: string };
declare function openBatchPicker(): void;
declare function toggleBatchPick(mid: string): void;
declare function wireMineToggle(context: string): void;
declare function wireSessionNote(): void;
declare function decorateHelpHints(el: HTMLElement): void;
declare function fitEntryHeader(): void;
declare function emptyState(msg: string): string;
declare function modal(html: string): HTMLElement;
declare function $(selector: string, parent?: HTMLElement): HTMLElement | null;
declare function confirm2(message: string, onConfirm: () => void): void;

interface ClassSchedule {
  dow: number;
  start: string;
  end: string;
  startDate?: string;
  endDate?: string;
}

interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface DrawResult {
  number: string;
  timestamp: Date;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class App {
  endNumber = signal('');
  digitCount = signal(0);
  displayDigits = signal<string[]>([]);
  currentIndex = signal(-1);
  isSpinning = signal(false);
  isSetup = signal(true);
  isComplete = signal(false);
  history = signal<DrawResult[]>([]);

  // Plain array — không dùng signal để tránh stale read
  private saved: string[] = [];
  private intervalId = -1;
  private timeoutId = -1;
  private spinStarted = false;

  setEndNumber() {
    const val = this.endNumber();
    const num = parseInt(val);
    if (!val || isNaN(num) || num < 1) return;
    const str = num.toString(); // đảm bảo là string
    this.endNumber.set(str);   // lưu lại dạng string
    const count = str.length;
    this.digitCount.set(count);
    this.displayDigits.set(new Array(count).fill('?'));
    this.saved = new Array(count).fill('');
    this.currentIndex.set(-1);
    this.isSetup.set(false);
    this.isComplete.set(false);
  }

  private getMaxForDigit(next: number): number {
    const endStr = this.endNumber().toString(); // ép string chắc chắn
    console.log('endStr:', endStr, '| next:', next, '| saved:', this.saved);
    for (let i = 0; i < next; i++) {
      const s = parseInt(this.saved[i]);
      const e = parseInt(endStr[i]);
      console.log(`  comparing saved[${i}]=${s} vs endStr[${i}]=${e}`);
      if (s < e) return 9;
    }
    const max = parseInt(endStr[next]);
    console.log('  maxDigit:', max);
    return max;
  }

  pressEnter() {
    if (this.isSpinning()) return;
    if (this.isComplete()) { this.startNewDraw(); return; }

    const next = this.currentIndex() + 1;
    if (next >= this.digitCount()) return;

    this.spinStarted = false; // reset trước
    this.currentIndex.set(next);
    this.isSpinning.set(true);

    this.intervalId = window.setInterval(() => {
      this.spinStarted = true; // ← bật sau tick đầu tiên
      const arr = [...this.displayDigits()];
      arr[next] = String(Math.floor(Math.random() * 10));
      this.displayDigits.set(arr);
    }, 80);

    this.timeoutId = window.setTimeout(() => {
      window.clearInterval(this.intervalId);
      this.spinStarted = false;

      const maxDigit = this.getMaxForDigit(next);
      const final = String(Math.floor(Math.random() * (maxDigit + 1)));

      this.saved[next] = final;

      const arr = [...this.displayDigits()];
      arr[next] = final;
      this.displayDigits.set(arr);

      this.isSpinning.set(false);

      if (next === this.digitCount() - 1) {
        window.setTimeout(() => this.finalizeDraw(), 200);
      }
    }, 2000);
  }

  finalizeDraw() {
    console.log('saved array:', this.saved);

    const result = this.saved.join('');
    const maxNum = parseInt(this.endNumber());
    const resultInt = parseInt(result);
    const isDuplicate = this.history().some(h => h.number === result);

    console.log('Result:', result, '| resultInt:', resultInt, '| maxNum:', maxNum);

    if (resultInt < 1 || resultInt > maxNum || isDuplicate) {
      window.setTimeout(() => this.startNewDraw(), 300);
      return;
    }

    this.isComplete.set(true);
    this.history.set([{ number: result, timestamp: new Date() }, ...this.history()]);
  }

  startNewDraw() {
    window.clearInterval(this.intervalId);
    window.clearTimeout(this.timeoutId);
    this.spinStarted = false;
    const count = this.digitCount();
    this.saved = new Array(count).fill('');
    this.displayDigits.set(new Array(count).fill('?'));
    this.currentIndex.set(-1);
    this.isComplete.set(false);
    this.isSpinning.set(false);
  }

  restart() {
    this.history.set([]);
    this.startNewDraw();
  }

  reset() {
    window.clearInterval(this.intervalId);
    window.clearTimeout(this.timeoutId);
    this.endNumber.set('');
    this.digitCount.set(0);
    this.displayDigits.set([]);
    this.saved = [];
    this.currentIndex.set(-1);
    this.isSetup.set(true);
    this.isComplete.set(false);
    this.isSpinning.set(false);
    this.history.set([]);
  }

  getDigitState(index: number): string {
    if (index === this.currentIndex() && this.isSpinning() && this.spinStarted) return 'spinning';
    if (index < this.currentIndex() || (index === this.currentIndex() && !this.isSpinning())) return 'done';
    return 'waiting';
  }

  range(n: number): number[] {
    return Array.from({ length: n }, (_, i) => i);
  }
}

import { Component, signal, HostListener } from '@angular/core';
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
  showWinner = signal(false);
  history = signal<DrawResult[]>([]);

  private saved: string[] = [];
  private intervalId = -1;
  private timeoutId = -1;
  private spinStarted = false;
  private pendingResult = '';

  // ─── Keyboard shortcuts ───────────────────────
  @HostListener('window:keydown', ['$event'])
  handleKey(e: KeyboardEvent) {
    if ((e.target as HTMLElement).tagName === 'INPUT') return;

    if (e.key === 'Enter') {
      e.preventDefault();
      this.pressEnter();
    }

    // Dùng e.code thay e.key để không bị ảnh hưởng bởi caps lock
    if (e.code === 'KeyR') {
      e.preventDefault();
      this.restart();
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      this.reset();
    }
  }

  setEndNumber() {
    const val = this.endNumber();
    const num = parseInt(val);
    if (!val || isNaN(num) || num < 1) return;
    const str = num.toString();
    this.endNumber.set(str);
    const count = str.length;
    this.digitCount.set(count);
    this.displayDigits.set(new Array(count).fill('?'));
    this.saved = new Array(count).fill('');
    this.pendingResult = '';
    this.currentIndex.set(-1);
    this.isSetup.set(false);
    this.isComplete.set(false);
    this.showWinner.set(false);
  }

  private generateValidNumber(): string {
    const maxNum = parseInt(this.endNumber());
    const count = this.digitCount();
    const usedNums = this.history().map(h => parseInt(h.number));

    if (maxNum > 10000) {
      let attempts = 0;
      while (attempts < 10000) {
        const rand = Math.floor(Math.random() * maxNum) + 1;
        if (!usedNums.includes(rand)) {
          return rand.toString().padStart(count, '0');
        }
        attempts++;
      }
      return '';
    }

    const available: number[] = [];
    for (let i = 1; i <= maxNum; i++) {
      if (!usedNums.includes(i)) available.push(i);
    }
    if (available.length === 0) return '';

    const pick = available[Math.floor(Math.random() * available.length)];
    return pick.toString().padStart(count, '0');
  }

  pressEnter() {
    // Nếu đang show winner → reset về draw mới
    if (this.showWinner()) {
      this.showWinner.set(false);
      this.startNewDraw();
      return;
    }

    if (this.isSpinning()) return;
    if (this.isSetup()) return;

    const next = this.currentIndex() + 1;
    if (next >= this.digitCount()) return;

    if (next === 0) {
      this.pendingResult = this.generateValidNumber();
      if (!this.pendingResult) {
        alert('Tất cả số đã được quay hết!');
        return;
      }
    }

    this.spinStarted = false;
    this.currentIndex.set(next);
    this.isSpinning.set(true);

    this.intervalId = window.setInterval(() => {
      this.spinStarted = true;
      const arr = [...this.displayDigits()];
      arr[next] = String(Math.floor(Math.random() * 10));
      this.displayDigits.set(arr);
    }, 80);

    // 5 giây
    this.timeoutId = window.setTimeout(() => {
      window.clearInterval(this.intervalId);
      this.spinStarted = false;

      const final = this.pendingResult[next];
      this.saved[next] = final;

      const arr = [...this.displayDigits()];
      arr[next] = final;
      this.displayDigits.set(arr);

      this.isSpinning.set(false);

      if (next === this.digitCount() - 1) {
        window.setTimeout(() => this.finalizeDraw(), 200);
      }
    }, 5000);
  }

  finalizeDraw() {
    const result = this.saved.join('');
    const maxNum = parseInt(this.endNumber());
    const resultInt = parseInt(result);
    const isDuplicate = this.history().some(h => h.number === result);

    if (resultInt < 1 || resultInt > maxNum || isDuplicate) {
      window.setTimeout(() => this.startNewDraw(), 300);
      return;
    }

    this.isComplete.set(true);
    this.showWinner.set(true);
    this.history.set([{
      number: result,
      timestamp: new Date()
    }, ...this.history()]);
  }

  startNewDraw() {
    window.clearInterval(this.intervalId);
    window.clearTimeout(this.timeoutId);
    this.spinStarted = false;
    this.pendingResult = '';
    const count = this.digitCount();
    this.saved = new Array(count).fill('');
    this.displayDigits.set(new Array(count).fill('?'));
    this.currentIndex.set(-1);
    this.isComplete.set(false);
    this.isSpinning.set(false);
    this.showWinner.set(false);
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
    this.pendingResult = '';
    this.currentIndex.set(-1);
    this.isSetup.set(true);
    this.isComplete.set(false);
    this.isSpinning.set(false);
    this.showWinner.set(false);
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

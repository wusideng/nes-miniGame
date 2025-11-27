// virtualpad.js
export class VirtualPad {
  constructor(canvas, onKeyEvent) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onKeyEvent = onKeyEvent;

    this.buttons = {
      UP: { x: 80, y: 460, r: 40 },
      DOWN: { x: 80, y: 560, r: 40 },
      LEFT: { x: 30, y: 510, r: 40 },
      RIGHT: { x: 130, y: 510, r: 40 },

      A: { x: 650, y: 520, r: 50 },
      B: { x: 560, y: 570, r: 50 },

      START: { x: 370, y: 520, r: 35 },
      SELECT: { x: 300, y: 520, r: 35 },
    };

    this.draw();
    this.bindTouch();
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.globalAlpha = 0.5;

    Object.keys(this.buttons).forEach((key) => {
      const b = this.buttons[key];
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = key === "A" ? "#ff4d4d" : key === "B" ? "#ff9f43" : key === "START" || key === "SELECT" ? "#999" : "#666";
      ctx.fill();

      ctx.fillStyle = "#fff";
      ctx.font = "26px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(key, b.x, b.y);
    });

    ctx.globalAlpha = 1;
  }

  bindTouch() {
    const rect = { top: 0, left: 0 };

    const findButton = (x, y) => {
      for (let k in this.buttons) {
        const b = this.buttons[k];
        const dx = x - b.x;
        const dy = y - b.y;
        if (dx * dx + dy * dy <= b.r * b.r) return k;
      }
      return null;
    };

    this.canvas.onTouchStart = (e) => {
      for (const t of e.touches) {
        const key = findButton(t.x, t.y);
        if (key) this.onKeyEvent(key, true);
      }
    };

    this.canvas.onTouchMove = (e) => {
      // optional
    };

    this.canvas.onTouchEnd = (e) => {
      // on end → release all buttons
      Object.keys(this.buttons).forEach((k) => this.onKeyEvent(k, false));
    };
  }
}

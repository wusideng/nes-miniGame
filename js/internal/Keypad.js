module.exports = {
  install(nes) {
    wx.onTouchStart((e) => this.handle(e, nes, true));
    wx.onTouchMove((e) => this.handle(e, nes, true));
    wx.onTouchEnd((e) => this.handle(e, nes, false));
  },

  handle(e, nes, pressed) {
    const t = e.changedTouches[0];
    const x = t.clientX;
    const y = t.clientY;

    let key = null;
    // 这里你自己根据 pad.png 的位置调整判定区域
    if (x < 200 && y > 300) key = "SELECT";
    else if (x > 200 && y > 300) key = "START";
    else if (x < 200 && y < 300) key = "A";
    else if (x > 200 && y < 300) key = "B";

    console.log("x:", x, "y:", y);
    console.log(key);
    if (!key) return;
    if (pressed) nes.pad1.pressButton(BUTTONS[key]);
    else nes.pad1.releaseButton(BUTTONS[key]);
  },
};

const BUTTONS = {
  A: 0,
  B: 1,
  SELECT: 2,
  START: 3,
  UP: 4,
  DOWN: 5,
  LEFT: 6,
  RIGHT: 7,
};

// Joypad.BUTTONS = {
//   A: 0,
//   B: 1,
//   SELECT: 2,
//   START: 3,
//   UP: 4,
//   DOWN: 5,
//   LEFT: 6,
//   RIGHT: 7,
// };

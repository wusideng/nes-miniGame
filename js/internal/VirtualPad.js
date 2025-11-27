// virtualpad.js
export default class VirtualPad {
  constructor(canvas, onKeyEvent) {
    console.log("VirtualPad constructor");
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onKeyEvent = onKeyEvent;
    this.activeButtons = {};
    // 定义在256x240 NES Canvas上的按钮区域（使用标准键名）
    this.buttonRegions = {
      // 方向键区域 - 左下角
      U: { minX: 40, maxX: 70, minY: 170, maxY: 200, key: "U" },
      D: { minX: 40, maxX: 70, minY: 200, maxY: 240, key: "D" },
      L: { minX: 10, maxX: 40, minY: 190, maxY: 220, key: "L" },
      R: { minX: 70, maxX: 100, minY: 190, maxY: 220, key: "R" },

      // 功能键区域 - 右下角
      A: { minX: 200, maxX: 240, minY: 170, maxY: 210, key: "A" },
      B: { minX: 170, maxX: 210, minY: 200, maxY: 240, key: "B" },
      START: { minX: 150, maxX: 190, minY: 150, maxY: 190, key: "START" },
      SELECT: { minX: 100, maxX: 140, minY: 150, maxY: 190, key: "SELECT" },
    };

    console.log("VirtualPad configured for NES Canvas (256x240)");

    this.draw();
    this.bindTouch();
  }
  draw() {
    // console.log("Drawing virtual pad on canvas:", this.canvas.width, "x", this.canvas.height);
    const ctx = this.ctx;

    // 保存当前Canvas状态
    ctx.save();

    // 设置绘制模式确保显示在最上层
    ctx.globalCompositeOperation = "source-over";

    // 清除虚拟手柄区域
    ctx.clearRect(0, this.canvas.height - 60, this.canvas.width, 60);

    // 绘制更明显的半透明背景层
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, this.canvas.height - 60, this.canvas.width, 60);

    // 绘制按钮（更明显的样式）
    Object.keys(this.buttonRegions).forEach((key) => {
      const region = this.buttonRegions[key];
      const centerX = (region.minX + region.maxX) / 2;
      const centerY = (region.minY + region.maxY) / 2;
      const width = region.maxX - region.minX;
      const height = region.maxY - region.minY;
      const radius = Math.min(width, height) / 2;

      // 按钮背景
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = this.activeButtons[key] ? "#ff9900" : key === "A" ? "#ff4d4d" : key === "B" ? "#ff9f43" : "#666";
      ctx.fill();

      // 按钮边框
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // 按钮文字
      ctx.fillStyle = "#fff";
      ctx.font = "bold 16px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(key, centerX, centerY);
    });

    // 恢复Canvas状态
    ctx.restore();
  }

  bindTouch() {
    // 屏幕上的按钮区域（使用屏幕坐标）
    this.screenButtonRegions = {
      // 方向键区域 - 屏幕左下角
      U: { minX: 55, maxX: 110, minY: 600, maxY: 700, key: "U" },
      D: { minX: 55, maxX: 110, minY: 720, maxY: 820, key: "D" },
      L: { minX: 15, maxX: 65, minY: 670, maxY: 770, key: "L" },
      R: { minX: 100, maxX: 150, minY: 670, maxY: 770, key: "R" },

      // 功能键区域 - 屏幕右下角
      A: { minX: 305, maxX: 669, minY: 591, maxY: 720, key: "A" },
      B: { minX: 260, maxX: 325, minY: 720, maxY: 830, key: "B" },
      START: { minX: 235, maxX: 300, minY: 535, maxY: 660, key: "START" },
      SELECT: { minX: 150, maxX: 210, minY: 535, maxY: 660, key: "SELECT" },
    };

    // 检测触摸点所在的屏幕按钮区域
    const findScreenButtonRegion = (screenX, screenY) => {
      console.log("Checking screen coordinates:", screenX, screenY);
      for (let key in this.screenButtonRegions) {
        const region = this.screenButtonRegions[key];
        if (screenX >= region.minX && screenX <= region.maxX && screenY >= region.minY && screenY <= region.maxY) {
          return key;
        }
      }
      return null;
    };

    // 全局触摸事件处理（使用屏幕坐标）
    const handleTouch = (e, pressed) => {
      const touches = e.changedTouches || [];
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        const key = findScreenButtonRegion(touch.clientX, touch.clientY);
        if (key) {
          this.onKeyEvent(key, pressed);
          if (pressed) {
            this.activeButtons[key] = true;
          } else {
            delete this.activeButtons[key];
          }
          // console.log("Screen button", key, pressed ? "pressed" : "released", "at screen:", touch.clientX, touch.clientY);
          this.draw();
        }
      }
    };

    wx.onTouchStart((e) => handleTouch(e, true));
    wx.onTouchMove((e) => handleTouch(e, true));
    wx.onTouchEnd((e) => handleTouch(e, false));
    wx.onTouchCancel((e) => handleTouch(e, false));

    console.log("VirtualPad initialized with region-based touch detection");
  }
}

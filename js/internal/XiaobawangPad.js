// 小霸王风格虚拟手柄实现（单Canvas叠加版本）
export default class XiaobawangPad {
  constructor(gameCanvas, onKeyEvent) {
    this.gameCanvas = gameCanvas;
    this.ctx = gameCanvas.getContext("2d");
    this.onKeyEvent = onKeyEvent;
    this.activeButtons = {};

    // 获取屏幕尺寸
    const systemInfo = wx.getSystemInfoSync();
    this.screenWidth = systemInfo.windowWidth;
    this.screenHeight = systemInfo.windowHeight;

    // 小霸王专用配色
    this.XB_PAD = {
      panel: "#E6E1D6", // 偏黄灰塑料
      panelShadow: "#C8C3B8",
      border: "#9C9C9C",
      dpad: "#1F1F1F",
      dpadShadow: "#000000",
      buttonA: "#8F1D1D",
      buttonB: "#8F1D1D",
      system: "#737373",
      text: "#2C2C2C",
    };

    // 手柄区域高度（屏幕30%）
    this.PAD_HEIGHT = Math.floor(this.screenHeight * 0.3);

    // 初始化布局
    this.initLayout();

    // 绑定触摸事件
    this.bindTouch();

    // 初始绘制
    this.draw();
  }
  initLayout() {
    // 游戏画面缩放后实际占用256x180区域
    const canvasWidth = 256;
    const canvasHeight = 210; // 总Canvas高度保持240

    console.log("NES Canvas dimensions:", canvasWidth, "x", canvasHeight);
    console.log("Scaled game area: 256x180, Pad area: 256x60");

    // 手柄区域固定在底部60像素
    const PAD_HEIGHT = 110;

    this.PAD_VIEW = {
      x: 0,
      y: 240, // 手柄从180开始，占据240-180=60像素
      width: canvasWidth,
      height: PAD_HEIGHT,
    };

    // 手柄按键布局 方向键（使用NES Canvas坐标）- 放大方向键
    this.DPAD = {
      x: 60, // 左侧区域
      y: this.PAD_VIEW.y + PAD_HEIGHT / 2,
      size: 50, // 从40放大到60
    };

    this.BTN = {
      A: { x: canvasWidth - 50, y: this.PAD_VIEW.y + PAD_HEIGHT / 2 - 15 },
      B: { x: canvasWidth - 110, y: this.PAD_VIEW.y + PAD_HEIGHT / 2 - 15 },
      r: 20,
    };

    this.SYS_BTNS = {
      SELECT: { x: canvasWidth / 2 - 10, y: this.PAD_VIEW.y + PAD_HEIGHT / 2 + 35 }, // 向右偏移20px
      START: { x: canvasWidth / 2 + 70, y: this.PAD_VIEW.y + PAD_HEIGHT / 2 + 35 }, // 向右偏移20px
    };

    console.log("XiaobawangPad layout for NES Canvas (256x240):", this.PAD_VIEW);
  }

  // 圆角矩形函数
  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // 绘制手柄底座
  drawPadBase() {
    const ctx = this.ctx;
    ctx.save();

    // 主面板
    ctx.fillStyle = this.XB_PAD.panel;
    ctx.strokeStyle = this.XB_PAD.border;
    ctx.lineWidth = 4;

    this.roundRect(ctx, this.PAD_VIEW.x + 6, this.PAD_VIEW.y, this.PAD_VIEW.width - 12, this.PAD_VIEW.height - 5, 26);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // 绘制十字键
  drawDPadXB(pressed) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = this.XB_PAD.dpad;

    const s = this.DPAD.size;
    const w = s * 0.26;

    ctx.translate(0, pressed ? 3 : 0);

    // 十字键中心
    ctx.fillRect(this.DPAD.x - w / 2 - 5, this.DPAD.y - s / 2 - 10, w, s);
    ctx.fillRect(this.DPAD.x - s / 2 - 5, this.DPAD.y - w / 2 - 10, s, w);

    ctx.restore();
  }

  // 绘制A/B按钮
  drawXBButton(cfg, pressed, key) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(0, pressed ? 3 : 0);

    ctx.fillStyle = this.XB_PAD.buttonA;
    ctx.beginPath();
    ctx.arc(cfg.x, cfg.y, this.BTN.r, 0, Math.PI * 2);
    ctx.fill();

    // 按钮文字
    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(key, cfg.x, cfg.y);

    ctx.restore();
  }

  // 绘制系统按钮
  drawSysBtn(x, y, label, pressed) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(0, pressed ? 2 : 0);
    ctx.fillStyle = this.XB_PAD.system;

    this.roundRect(ctx, x - 30, y - 10, 60, 20, 6);
    ctx.fill();

    // 按钮文字
    ctx.fillStyle = "#fff";
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y);

    ctx.restore();
  }

  draw() {
    const ctx = this.ctx;

    // console.log("Drawing XiaobawangPad on single canvas...");
    // console.log("Screen dimensions:", this.screenWidth, "x", this.screenHeight);
    // console.log("Pad area:", this.PAD_VIEW);

    // 保存Canvas状态
    ctx.save();

    // 设置绘制模式确保显示在最上层
    ctx.globalCompositeOperation = "source-over";

    // 清除手柄区域
    ctx.clearRect(this.PAD_VIEW.x, this.PAD_VIEW.y, this.PAD_VIEW.width, this.PAD_VIEW.height);

    // 绘制手柄底座
    this.drawPadBase();

    // 绘制十字键
    this.drawDPadXB(this.activeButtons["U"] || this.activeButtons["D"] || this.activeButtons["L"] || this.activeButtons["R"]);

    // 绘制A/B按钮（支持AB组合键视觉反馈）
    const aPressed = this.activeButtons["A"] || this.activeButtons["AB"];
    const bPressed = this.activeButtons["B"] || this.activeButtons["AB"];

    if (aPressed) this.drawXBButton(this.BTN.A, true, "A");
    else this.drawXBButton(this.BTN.A, false, "A");

    if (bPressed) this.drawXBButton(this.BTN.B, true, "B");
    else this.drawXBButton(this.BTN.B, false, "B");

    // 绘制系统按钮
    this.drawSysBtn(this.SYS_BTNS.SELECT.x, this.SYS_BTNS.SELECT.y, "SELECT", this.activeButtons["SELECT"]);
    this.drawSysBtn(this.SYS_BTNS.START.x, this.SYS_BTNS.START.y, "START", this.activeButtons["START"]);

    // 恢复Canvas状态
    ctx.restore();

    // console.log("XiaobawangPad drawing completed");
  }

  bindTouch() {
    // 获取Canvas在屏幕中的位置信息
    const canvasInfo = wx.getSystemInfoSync();
    const canvasWidth = 256;
    const canvasHeight = 180;

    // 检测触摸点所在的手柄按钮区域（使用屏幕坐标）
    const findButtonRegion = (screenX, screenY) => {
      console.log("Touch at screen:", screenX, screenY);
      console.log("Pad view area:", this.PAD_VIEW);

      // 将屏幕坐标转换为Canvas坐标
      // 假设Canvas位于屏幕中央（微信小游戏常见布局）
      const screenWidth = canvasInfo.windowWidth;
      const screenHeight = canvasInfo.windowHeight;

      const scale = Math.min(screenWidth / canvasWidth, screenHeight / canvasHeight);
      const offsetX = (screenWidth - canvasWidth * scale) / 2;
      const offsetY = (screenHeight - canvasHeight * scale) / 2;

      // 转换为Canvas坐标
      const x = (screenX - offsetX) / scale;
      const y = (screenY - offsetY) / scale;

      console.log("Touch in canvas:", x, y);

      // 检查是否在手柄区域内
      if (y < this.PAD_VIEW.y - 40 || y > this.PAD_VIEW.y + this.PAD_VIEW.height + 20) {
        console.log("Touch outside pad area");
        return null;
      }

      // 检查十字键区域（扩大检测范围）
      const dpadX = x - this.DPAD.x;
      const dpadY = y - this.DPAD.y + 30;

      // 扩大检测区域为原大小的1.5倍
      const extendedSize = this.DPAD.size * 1.5;

      if (Math.abs(dpadX) <= extendedSize / 2 && Math.abs(dpadY) <= extendedSize / 2) {
        // 在扩大的区域内，但优先检测中心十字区域
        if (Math.abs(dpadX) <= this.DPAD.size / 2 && Math.abs(dpadY) <= this.DPAD.size / 2) {
          // 在原始十字键区域内
          if (Math.abs(dpadX) > Math.abs(dpadY)) {
            return dpadX > 0 ? "R" : "L";
          } else {
            return dpadY > 0 ? "D" : "U";
          }
        } else {
          // 在扩展区域内，根据相对位置判断方向
          const angle = Math.atan2(dpadY, dpadX);
          const degrees = (angle * 180) / Math.PI;

          if (degrees >= -45 && degrees < 45) return "R";
          else if (degrees >= 45 && degrees < 135) return "D";
          else if (degrees >= 135 || degrees < -135) return "L";
          else return "U";
        }
      }
      console.log("strat Y:", Math.abs(y - this.SYS_BTNS.START.y));
      console.log("strat X:", Math.abs(x - this.SYS_BTNS.START.x));
      // AB组合按钮区域检测（滑动组合触发方案）
      const abCenterX = (this.BTN.A.x + this.BTN.B.x) / 2;
      const abCenterY = (this.BTN.A.y + this.BTN.B.y) / 2 - 20;
      const abDist = Math.sqrt(Math.pow(x - abCenterX, 2) + Math.pow(y - abCenterY, 2));

      // 如果在AB组合区域内
      if (abDist <= this.BTN.r * 2.5) {
        const dx = x - abCenterX; // x轴偏移量
        const threshold = this.BTN.r * 0.6; // 滑动阈值（按钮半径的60%）

        // 滑动组合触发逻辑
        if (dx < -threshold) return "A"; // 左倾 = A
        if (dx > threshold) return "B"; // 右倾 = B
        return "AB"; // 中间 = AB
      }

      // 检查SELECT按钮（向下调整10像素）
      if (Math.abs(x - this.SYS_BTNS.SELECT.x) <= 30 && Math.abs(y - (this.SYS_BTNS.SELECT.y + 20)) <= 20) return "SELECT";

      // 检查START按钮（向下调整10像素）
      if (Math.abs(x - this.SYS_BTNS.START.x) <= 30 && Math.abs(y - (this.SYS_BTNS.START.y + 20)) <= 20) return "START";

      return null;
    };

    // 跟踪每个触摸点的状态
    this.activeTouches = new Map();

    // 处理触摸状态变化
    const handleTouchStateChange = (touchId, key, pressed) => {
      if (key) {
        console.log("Button state change:", key, pressed, "from touch:", touchId);

        // 更新触摸点状态
        if (pressed) {
          this.activeTouches.set(touchId, key);
          this.activeButtons[key] = true;
        } else {
          this.activeTouches.delete(touchId);
          delete this.activeButtons[key];
        }

        this.onKeyEvent(key, pressed);
        this.draw();
      }
    };

    // 触摸开始事件
    wx.onTouchStart((e) => {
      const touches = e.changedTouches || [];
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        const key = findButtonRegion(touch.clientX, touch.clientY);
        handleTouchStateChange(touch.identifier, key, true);
      }
    });

    // 触摸移动事件 - 只更新位置，不改变按键状态
    wx.onTouchMove((e) => {
      const touches = e.changedTouches || [];
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        const currentKey = this.activeTouches.get(touch.identifier);
        const newKey = findButtonRegion(touch.clientX, touch.clientY);

        // 如果触摸点移动到了不同的按钮区域
        if (currentKey && newKey && currentKey !== newKey) {
          // 释放旧按钮，按下新按钮
          handleTouchStateChange(touch.identifier, currentKey, false);
          handleTouchStateChange(touch.identifier, newKey, true);
        }
      }
    });

    // 触摸结束事件
    wx.onTouchEnd((e) => {
      const touches = e.changedTouches || [];
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        const currentKey = this.activeTouches.get(touch.identifier);
        if (currentKey) {
          handleTouchStateChange(touch.identifier, currentKey, false);
        }
      }
    });

    // 触摸取消事件
    wx.onTouchCancel((e) => {
      const touches = e.changedTouches || [];
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        const currentKey = this.activeTouches.get(touch.identifier);
        if (currentKey) {
          handleTouchStateChange(touch.identifier, currentKey, false);
        }
      }
    });
  }
}

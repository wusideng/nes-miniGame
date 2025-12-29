module.exports = {
  install(nes) {
    let dpadTouchId = null;
    let lastAxis = { hor: 0, ver: 0 }; // 防抖：记录上一次的方向
    let axisLock = null; // 'H' | 'V' - 主方向锁定状态
    let currentAxis = { hor: 0, ver: 0 }; // 当前轴向量
    let lastDPadTouchTime = 0; // 最后有效触摸时间（用于心跳监测）

    // 三层D-Pad结构参数（基于视觉半径60）
    const VISUAL_RADIUS = 60; // 视觉区半径 R
    const ACTIVE_RADIUS = 84; // 活动区半径 1.4 × R = 84
    const CATCH_RADIUS = 120; // 捕获区半径 2.0 × R = 120

    // 方向键中心坐标（向右调整10像素）
    const DPAD = { x: 100, y: 200 };

    // 三层区域检测函数
    const inCatchZone = (dx, dy) => {
      return dx * dx + dy * dy <= CATCH_RADIUS * CATCH_RADIUS;
    };

    const inActiveZone = (dx, dy) => {
      return dx * dx + dy * dy <= ACTIVE_RADIUS * ACTIVE_RADIUS;
    };

    const inVisualZone = (dx, dy) => {
      return dx * dx + dy * dy <= VISUAL_RADIUS * VISUAL_RADIUS;
    };

    // 方向键区域检测函数（使用捕获区）
    const isDPadArea = (x, y) => {
      console.log("x:", x, "y:", y);
      const dx = x - DPAD.x;
      const dy = y - DPAD.y;
      return inCatchZone(dx, dy);
    };

    // 获取轴向量（带死区防抖）
    const getAxis = (dx, dy, deadzone = 20) => {
      const distance = Math.sqrt(dx * dx + dy * dy);

      // 应用死区
      if (distance < deadzone) {
        return { hor: 0, ver: 0 };
      }

      // 标准化向量
      const hor = distance > 0 ? dx / distance : 0;
      const ver = distance > 0 ? dy / distance : 0;

      return { hor, ver };
    };

    // 应用方向
    const applyDirection = (vector) => {
      // 先释放所有方向
      nes.pad1.releaseButton(BUTTONS["UP"]);
      nes.pad1.releaseButton(BUTTONS["DOWN"]);
      nes.pad1.releaseButton(BUTTONS["LEFT"]);
      nes.pad1.releaseButton(BUTTONS["RIGHT"]);

      // 根据向量按下对应方向
      if (vector.hor > 0.5) nes.pad1.pressButton(BUTTONS["RIGHT"]);
      if (vector.hor < -0.5) nes.pad1.pressButton(BUTTONS["LEFT"]);
      if (vector.ver > 0.5) nes.pad1.pressButton(BUTTONS["DOWN"]);
      if (vector.ver < -0.5) nes.pad1.pressButton(BUTTONS["UP"]);
    };

    // 检查是否移出D-Pad半径（保持向后兼容）
    const isOutsideDPad = (dx, dy) => {
      return !inCatchZone(dx, dy);
    };

    // 决定主轴方向
    const decideAxis = (dx, dy) => {
      return Math.abs(dx) > Math.abs(dy) ? "H" : "V";
    };

    // 根据锁定轴解析方向
    const resolveDirection = (dx, dy) => {
      const dead = 20; // 死区阈值
      let hor = 0,
        ver = 0;

      if (axisLock === "H") {
        // 横向锁定：优先处理横向移动
        if (dx > dead) hor = 1;
        else if (dx < -dead) hor = -1;

        // 纵向移动：如果纵向移动明显强于横向，则切换锁定轴
        if (Math.abs(dy) > Math.abs(dx) * 1.5 && Math.abs(dy) > dead) {
          axisLock = "V";
          console.log("Axis lock switched to V");
        }
      } else {
        // 纵向锁定：优先处理纵向移动
        if (dy > dead) ver = 1;
        else if (dy < -dead) ver = -1;

        // 横向移动：如果横向移动明显强于纵向，则切换锁定轴
        if (Math.abs(dx) > Math.abs(dy) * 1.5 && Math.abs(dx) > dead) {
          axisLock = "H";
          console.log("Axis lock switched to H");
        }
      }

      return { hor, ver };
    };

    // 更新方向（带方向锁定状态机和实时捕获区检查）
    const updateDirection = (touch) => {
      const dx = touch.clientX - DPAD.x;
      const dy = touch.clientY - DPAD.y;

      // 更新最后有效触摸时间（用于心跳监测）
      lastDPadTouchTime = Date.now();

      // 第二层防线：touchmove实时检测是否还在捕获区
      if (!inCatchZone(dx, dy)) {
        forceReleaseDPad("leave-catch-zone-in-move");
        return;
      }

      // 首次按下：锁定主轴
      if (!axisLock) {
        axisLock = decideAxis(dx, dy);
        console.log("Initial axis lock:", axisLock);
      }

      // 只在活动区内进行方向计算
      if (inActiveZone(dx, dy)) {
        // 根据锁定轴解析方向
        currentAxis = resolveDirection(dx, dy);

        // 只在实际有输入时更新
        if (currentAxis.hor !== 0 || currentAxis.ver !== 0) {
          applyDirection(currentAxis);
          lastAxis = currentAxis;
        }
      } else {
        // 在捕获区内但不在活动区：保持最后的方向
        console.log("In catch zone but outside active zone, maintaining direction");
      }
    };

    // 释放所有方向
    const releaseAllDirections = () => {
      nes.pad1.releaseButton(BUTTONS["UP"]);
      nes.pad1.releaseButton(BUTTONS["DOWN"]);
      nes.pad1.releaseButton(BUTTONS["LEFT"]);
      nes.pad1.releaseButton(BUTTONS["RIGHT"]);
    };

    // 第一层防线：touchend/touchcancel释放
    const tryReleaseByChangedTouches = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === dpadTouchId) {
          forceReleaseDPad("changedTouches");
        }
      }
    };

    // 方向键触摸事件处理
    wx.onTouchStart((e) => {
      console.log("touch start");
      for (const t of e.touches) {
        if (isDPadArea(t.clientX, t.clientY) && dpadTouchId === null) {
          dpadTouchId = t.identifier;
          axisLock = null; // 每次新触摸开始都重置方向锁定
          lastDPadTouchTime = Date.now(); // 记录有效触摸时间
          updateDirection(t);
          break;
        }
      }
    });

    wx.onTouchMove((e) => {
      for (const t of e.touches) {
        if (t.identifier === dpadTouchId) {
          updateDirection(t);
        }
      }
    });

    wx.onTouchEnd(tryReleaseByChangedTouches);
    wx.onTouchCancel(tryReleaseByChangedTouches);

    // 第三层防线：帧级方向心跳监测
    const originalRun = nes.run;
    nes.run = function () {
      // 心跳检查：如果100ms内没有有效触摸，强制释放
      if (dpadTouchId !== null && Date.now() - lastDPadTouchTime > 100) {
        forceReleaseDPad("heartbeat-timeout");
      }
      return originalRun.apply(this, arguments);
    };

    // 原有的按钮处理逻辑保持不变
    wx.onTouchStart((e) => this.handle(e, nes, true));
    wx.onTouchMove((e) => this.handle(e, nes, true));
    wx.onTouchEnd((e) => this.handle(e, nes, false));
  },

  handle(e, nes, pressed) {
    const touches = e.changedTouches;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const x = t.clientX;
      const y = t.clientY;

      // 跳过方向键区域（由专门的逻辑处理）
      const dpadX = DPAD.x;
      const dpadY = DPAD.y;
      const dpadRadius = 50; // 方向键检测半径（从40扩大到60）
      const dist = Math.sqrt(Math.pow(x - dpadX, 2) + Math.pow(y - dpadY, 2));

      if (dist <= dpadRadius) {
        continue; // 方向键区域跳过
      }

      let key = null;
      // 这里你自己根据 pad.png 的位置调整判定区域
      if (x < 210 && y > 300) key = "SELECT";
      else if (x > 210 && y > 300) key = "START";
      else if (x < 210 && y < 300) key = "A";
      else if (x > 210 && y < 300) key = "B";

      console.log("button x:", x, "y:", y);
      console.log("button:", key);
      if (!key) continue;
      if (pressed) nes.pad1.pressButton(BUTTONS[key]);
      else nes.pad1.releaseButton(BUTTONS[key]);
    }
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

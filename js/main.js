// import NesJs from "./libs/nes"; // 导入NES模拟器
import NesJs from "./core/index"; // 导入NES模拟器
// NES 游戏配置
const NES_GAME_URL = "https://sdy.visualstreet.cn/wxgame/Double%20Dragon3.nes";
var canvas = null;
var ctx = null;

/**
 * 游戏主函数 - 支持自研游戏和NES游戏
 */
export default class Main {
  constructor() {
    canvas = wx.createCanvas(); // 创建Canvas画布
    ctx = canvas.getContext("2d"); // 获取canvas的2D绘图上下文
    // this.draw();
    // 开始游戏
    this.start();
  }

  // 绘制函数
  draw() {
    // 确保canvas在最上层
    canvas.style.zIndex = "9999";

    // 设置画布的宽高
    canvas.width = 300; // 设定画布宽度
    canvas.height = 300; // 设定画布高度
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // 填充背景颜色
    ctx.fillStyle = "#f0f0f0"; // 设置背景颜色
    ctx.fillRect(0, 0, canvas.width, canvas.height); // 填充整个画布
    // 绘制带颜色的矩形块
    ctx.fillStyle = "#ff5733"; // 设置矩形颜色
    ctx.fillRect(50, 50, 200, 200); // 绘制矩形块，位置(50, 50)，宽高为200
    // 可以添加更多绘制元素
  }

  /**
   * 加载并运行NES游戏
   */
  async loadNESGame() {
    try {
      // 显示加载提示
      console.log("Loading NES game from:", NES_GAME_URL);
      const that = this; // 保存this引用
      wx.request({
        url: NES_GAME_URL,
        responseType: "arraybuffer",
        success(res) {
          console.log("loading NES game success:", res);
          that.runNESGame(res.data);
        },
        fail(error) {
          console.error("Error loading NES game:", error);
        },
        complete(msg) {
          // 加载完成
          console.log("NES game loaded:", msg);
        },
      });
    } catch (error) {
      console.error("Error loading NES game:", error);
      // 失败时切换回射击游戏
      this.switchMode("shooter");
    }
  }

  /**
   * 运行NES游戏
   */
  runNESGame(buffer) {
    console.log("Running NES game...");
    try {
      console.log(NesJs);
      // 创建ROM
      const rom = new NesJs.Rom(buffer);

      // 创建NES实例
      this.nes = new NesJs.Nes();
      this.nes.setRom(rom);

      // 设置显示到Canvas
      this.nes.setDisplay(new NesJs.Display(canvas));

      // 设置音频
      try {
        this.nes.setAudio(new NesJs.Audio());
      } catch (e) {
        console.log("Audio not supported:", e.message);
      }

      // 启动NES
      this.nes.bootup();

      // 开始运行
      this.nes.run();

      console.log("NES game started successfully");
    } catch (e) {
      console.error("Error running NES game:", e);
    }
  }

  // 使用箭头函数保持this指向
  listener = (res) => {
    console.log("触摸事件触发:", res);
    console.log("this.nes:", res.type);
    // 这里可以添加触摸处理逻辑
    const touch = res.touches[0];
    if (res.type === "touchstart") {
      if (touch) {
        console.log(`触摸位置: x=${touch.clientX}, y=${touch.clientY}`);
        // 可以在这里调用按钮点击检测
        this.handleTouch(touch.clientX, touch.clientY);
      }
    }
    if (res.type === "touchend") {
      // 可以在这里调用按钮点击检测
      this.releaseTouch();
    }
  };

  loadNESControl() {
    console.log("Loading NES control...");
    const that = this;

    // 只注册监听，不立即取消
    wx.onTouchStart(this.listener);
    wx.onTouchEnd(this.listener);

    console.log("触摸事件监听器已注册");
  }

  /**
   * 处理触摸事件
   * @param {number} x 触摸点X坐标
   * @param {number} y 触摸点Y坐标
   */
  handleTouch(x, y) {
    console.log(`处理触摸: x=${x}, y=${y}`);
    if (x < 180) {
      console.log("运行 NES START");
      this.nes.pad1.pressButton(3);
    } else {
      console.log("运行 NES SELECT");
      this.nes.pad1.pressButton(2);
    }
  }

  releaseTouch() {
    console.log("释放 NES START");
    this.nes.pad1.releaseButton(3);
  }

  /**
   *
   */
  pushStopButton() {
    console.log("停止NES游戏");
    this.nes.stop();
    this.nes.pad1.releaseButton(3);
    // this.nes.pad1.releaseButton(this.nes.Joypad.BUTTONS.START);
  }

  /**
   *
   */
  pushStepButton() {
    console.log("运行NES游戏一步");
    console.log("this.nes.Joypad:", this.nes);
    this.nes.pad1.pressButton(3);
    // this.nes.pad1.pressButton(this.nes.Joypad.BUTTONS.START);
  }

  /**
   * 开始或重启游戏
   */
  start() {
    this.loadNESGame();
    this.loadNESControl();
  }
}

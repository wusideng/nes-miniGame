// import NesJs from "./libs/nes"; // 导入NES模拟器
import NesJs from "./core/index"; // 导入NES模拟器
import XiaobawangPad from "./internal/XiaobawangPad";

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
    // 开始游戏
    this.start();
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
      // 创建ROM
      const rom = new NesJs.Rom(buffer);

      // 创建NES实例
      this.nes = new NesJs.Nes();
      this.nes.setRom(rom);
      // 设置显示到Canvas（保持NES标准256x240）
      this.nes.setDisplay(new NesJs.Display(canvas));

      console.log("NES standard display set (256x240)");

      // 设置音频
      try {
        console.log("Setting up audio...");
        this.nes.setAudio(new NesJs.Audio());
      } catch (e) {
        console.log("Audio not supported:", e.message);
      }

      // 启动NES
      this.nes.bootup();

      // 创建小霸王手柄实例（单Canvas模式）
      this.xiaobawangPad = new XiaobawangPad(canvas, (key, pressed) => {
        const BUTTONS = {
          A: 0,
          B: 1,
          SELECT: 2,
          START: 3,
          U: 4,
          D: 5,
          L: 6,
          R: 7,
        };

        if (BUTTONS[key] !== undefined) {
          console.log("XiaobawangPad key event:", key, pressed);
          if (pressed) {
            this.nes.pad1.pressButton(BUTTONS[key]);
          } else {
            this.nes.pad1.releaseButton(BUTTONS[key]);
          }
        }
      });

      // 开始运行
      this.nes.run();

      // 在游戏循环中处理缩放和手柄绘制
      const originalRun = this.nes.run;
      this.nes.run = () => {
        // 先清除整个Canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 运行原始NES循环
        originalRun.call(this.nes);

        // 缩放游戏画面到256x180区域
        ctx.save();
        const scale = 180 / 240;
        const scaledWidth = 256 * scale;
        const offsetX = (256 - scaledWidth) / 2;

        ctx.translate(offsetX, 0);
        ctx.scale(scale, scale);

        // 重新绘制NES画面（现在会绘制到缩放后的区域）
        if (this.nes.ppu.display) {
          this.nes.ppu.display.updateScreen();
        }

        ctx.restore();

        // 绘制小霸王手柄（在180-240区域）
        if (this.xiaobawangPad) {
          this.xiaobawangPad.draw();
        }
      };

      // 初始运行一次以设置画面
      this.nes.run();

      console.log("NES game started successfully with XiaobawangPad (Single Canvas)");
    } catch (e) {
      console.error("Error running NES game:", e);
    }
  }

  /**
   * 开始或重启游戏
   */
  start() {
    this.loadNESGame();
    // this.loadNESControl();
  }
}

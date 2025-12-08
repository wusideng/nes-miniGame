// import NesJs from "./libs/nes"; // 导入NES模拟器
import NesJs from "./core/index"; // 导入NES模拟器
import VirtualPad from "./internal/VirtualPad";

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

      // 设置显示到Canvas
      this.nes.setDisplay(new NesJs.Display(canvas));

      // 设置音频
      try {
        console.log("Setting up audio...");
        this.nes.setAudio(new NesJs.Audio());
      } catch (e) {
        console.log("Audio not supported:", e.message);
      }

      // 启动NES
      this.nes.bootup();

      // 创建虚拟手柄实例
      this.virtualPad = new VirtualPad(canvas, (key, pressed) => {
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
          console.log("VirtualPad key event:", key, pressed);
          if (pressed) {
            this.nes.pad1.pressButton(BUTTONS[key]);
          } else {
            this.nes.pad1.releaseButton(BUTTONS[key]);
          }
        }
      });

      // 开始运行
      this.nes.run();

      // 在游戏循环中重新绘制虚拟手柄
      const originalRun = this.nes.run;
      this.nes.run = () => {
        originalRun.call(this.nes);
        // 重新绘制虚拟手柄
        if (this.virtualPad) {
          this.virtualPad.draw();
        }
      };

      // 初始绘制一次
      this.virtualPad.draw();
      console.log("NES game started successfully with VirtualPad");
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

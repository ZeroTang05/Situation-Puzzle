/** Remotion 渲染配置：输出 JPEG 帧再由内置 ffmpeg 编码，画面细节优先。 */
import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);

import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import {
  initLogging,
  createLogger,
} from './logger.js';

const journal = createLogger(import.meta.url);

// Ordered low -> high. Each entry maps a filename to the CSS class
// that carries its color/background (defined in stylesheet.css).
const LEVEL_ORDER = [
  { file: 'icon1-symbolic.svg', cssClass: 'lamp-level-1' },
  { file: 'icon2-symbolic.svg', cssClass: 'lamp-level-2' },
  { file: 'icon3-symbolic.svg', cssClass: 'lamp-level-3' },
];

const BIN_SIZE = 64;

class MyPanelButton extends PanelMenu.Button {
  static {
    GObject.registerClass(this);
  }

  constructor(extensionPath) {
    super(0.0, 'MyPanelButton');

    this._extensionPath = extensionPath;
    this._levelIndex = 0;

    this._icon = new St.Icon({
      icon_size: 64,
      style_class: 'system-status-icon',
    });

    this._iconBin = new St.Bin({
      child: this._icon,
      style_class: 'lamp-icon-bin', // border-radius lives in the stylesheet now
      width: BIN_SIZE,
      height: BIN_SIZE,
      x_align: Clutter.ActorAlign.CENTER,
      y_align: Clutter.ActorAlign.CENTER,
    });
    this.add_child(this._iconBin);

    this._setLevel(this._levelIndex);

    this.connect('button-press-event', (actor, event) => {
      const button = event.get_button();

      if (button === Clutter.BUTTON_PRIMARY) {
        this._levelIndex = (this._levelIndex + 1) % LEVEL_ORDER.length;
        journal(`Left click: cycling to level ${this._levelIndex}`);
        this._setLevel(this._levelIndex);
      } else if (button === Clutter.BUTTON_SECONDARY) {
        journal('Right click detected');
      }

      return Clutter.EVENT_STOP;
    });
  }

  _setLevel(index) {
    const level = LEVEL_ORDER[index];
    const iconPath = GLib.build_filenamev([this._extensionPath, 'icons', level.file]);
    const file = Gio.File.new_for_path(iconPath);

    if (!file.query_exists(null)) {
      journal(`Icon file not found: ${iconPath}`);
      return;
    }

    this._icon.gicon = new Gio.FileIcon({ file });

    // Swap CSS classes instead of building inline styles at runtime.
    for (const { cssClass } of LEVEL_ORDER)
      this._iconBin.remove_style_class_name(cssClass);
    this._iconBin.add_style_class_name(level.cssClass);
  }
}

export default class MyExtension extends Extension {
  constructor(metadata) {
    super(metadata);
  }

  enable() {
    initLogging(this.uuid, 'both', false);
    journal(`Enabled`);
    this.myButton = new MyPanelButton(this.path);
    Main.panel.addToStatusArea('my-button', this.myButton);
  }

  disable() {
    if (this.myButton) {
      this.myButton.destroy();
      this.myButton = null;
    }
  }
}
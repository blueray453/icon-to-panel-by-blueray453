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

// Ordered low -> high; array order IS the cycle order.
const LEVEL_ORDER = [
  'icon1-symbolic.svg',
  'icon2-symbolic.svg',
  'icon3-symbolic.svg',
];

const LEVEL_TINTS = {
  'icon1-symbolic.svg': { color: '#c9a227', bg: [255, 214, 92], alpha: 0.20 },
  'icon2-symbolic.svg': { color: '#e8b923', bg: [255, 196, 46], alpha: 0.40 },
  'icon3-symbolic.svg': { color: '#ffb800', bg: [255, 170, 0], alpha: 0.60 },
};

const BIN_SIZE = 64;

class MyPanelButton extends PanelMenu.Button {
  static {
    GObject.registerClass(this);
  }

  constructor(extensionPath) {
    super(0.0, 'MyPanelButton');

    this._extensionPath = extensionPath;
    this._levelIndex = 0; // start at icon1

    this._icon = new St.Icon({
      icon_size: 64,
      style_class: 'system-status-icon',
    });

    this._iconBin = new St.Bin({
      child: this._icon,
      style_class: 'lamp-icon-bin',
      width: BIN_SIZE,
      height: BIN_SIZE,
      x_align: Clutter.ActorAlign.CENTER,
      y_align: Clutter.ActorAlign.CENTER,
      style: `border-radius: ${BIN_SIZE / 2}px; background-color: transparent;`,
    });
    this.add_child(this._iconBin);

    // Show icon1 immediately — system-run-symbolic never appears.
    this._setIconFromFile(LEVEL_ORDER[this._levelIndex]);

    this.connect('button-press-event', (actor, event) => {
      const button = event.get_button();

      if (button === Clutter.BUTTON_PRIMARY) {
        this._levelIndex = (this._levelIndex + 1) % LEVEL_ORDER.length;
        const filename = LEVEL_ORDER[this._levelIndex];
        journal(`Left click: cycling to ${filename}`);
        this._setIconFromFile(filename);
      } else if (button === Clutter.BUTTON_SECONDARY) {
        journal('Right click detected');
        // right-click behavior can go here if you want it later
      }

      return Clutter.EVENT_STOP;
    });
  }

  // filename should live in <extension>/icons/<filename>
  _setIconFromFile(filename) {
    const iconPath = GLib.build_filenamev([this._extensionPath, 'icons', filename]);
    const file = Gio.File.new_for_path(iconPath);

    if (!file.query_exists(null)) {
      journal(`Icon file not found: ${iconPath}`);
      return;
    }

    this._icon.gicon = new Gio.FileIcon({ file });
    this._applyTint(filename);
  }

  _applyTint(filename) {
    const tint = LEVEL_TINTS[filename];
    const radius = `${BIN_SIZE / 2}px`;

    if (!tint) {
      this._iconBin.set_style(`border-radius: ${radius}; background-color: transparent;`);
      this._icon.set_style('color: inherit;');
      return;
    }

    const [r, g, b] = tint.bg;
    const rgba = `rgba(${r}, ${g}, ${b}, ${tint.alpha})`;
    this._iconBin.set_style(`border-radius: ${radius}; background-color: ${rgba};`);
    this._icon.set_style(`color: ${tint.color};`);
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
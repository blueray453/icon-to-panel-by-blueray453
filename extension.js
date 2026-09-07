import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {
  initLogging,
  createLogger,
} from './logger.js';

const journal = createLogger(import.meta.url);

// rgb + alpha per level, low -> high intensity
const LEVEL_TINTS = {
  'icon1-symbolic.svg': { rgb: [255, 214, 92], alpha: 0.20 },
  'icon2-symbolic.svg': { rgb: [255, 196, 46], alpha: 0.40 },
  'icon3-symbolic.svg': { rgb: [255, 170, 0], alpha: 0.60 },
  'icon4-symbolic.svg': { rgb: [255, 90, 0], alpha: 0.85 },
};

class MyPanelButton extends PanelMenu.Button {
  static {
    GObject.registerClass(this);
  }

  constructor(extensionPath) {
    super(0.0, 'MyPanelButton');

    this._extensionPath = extensionPath;

    // Create an icon (default)
    this._icon = new St.Icon({
      icon_name: 'system-run-symbolic',
      icon_size: 56,
      style_class: 'system-status-icon',
    });

    // Wrap in a Bin so background-color has padding to sit in,
    // instead of hugging the icon's alpha bounds exactly.
    this._iconBin = new St.Bin({
      child: this._icon,
      style_class: 'lamp-icon-bin',
      style: 'padding: 2px 4px; border-radius: 12px;',
    });
    this.add_child(this._iconBin);

    this.connect('button-press-event', (actor, event) => {
      let button = event.get_button();
      if (button === Clutter.BUTTON_PRIMARY) {
        journal(`Left click detected!`);
        this.menu.removeAll();

        let item1 = new PopupMenu.PopupMenuItem('Left Menu Item 1');
        let item2 = new PopupMenu.PopupMenuItem('Left Menu Item 2');

        item1.connect('activate', () => {
          journal('Left Menu Item 1 clicked!');
          this._setIconFromFile('icon1-symbolic.svg');
        });
        item2.connect('activate', () => {
          journal('Left Menu Item 2 clicked!');
          this._setIconFromFile('icon2-symbolic.svg');
        });

        this.menu.addMenuItem(item1);
        this.menu.addMenuItem(item2);
        this.menu.open(true);
      } else if (button === Clutter.BUTTON_SECONDARY) {
        journal(`Right click detected!`);
        this.menu.removeAll();

        let item1 = new PopupMenu.PopupMenuItem('Right Menu Item 1');
        let item2 = new PopupMenu.PopupMenuItem('Right Menu Item 2');

        item1.connect('activate', () => {
          journal('Right Menu Item 1 clicked!');
          this._setIconFromFile('icon3-symbolic.svg');
        });
        item2.connect('activate', () => {
          journal('Right Menu Item 2 clicked!');
          this._setIconFromFile('icon4-symbolic.svg');
        });

        this.menu.addMenuItem(item1);
        this.menu.addMenuItem(item2);
        this.menu.open(true);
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

  // Sets a colored background behind the icon bin. Background-color
  // is not affected by St's symbolic icon masking, so it always
  // renders in true color regardless of theme — unlike icon pixels.
  _applyTint(filename) {
    const tint = LEVEL_TINTS[filename];
    if (!tint) {
      this._iconBin.set_style('padding: 2px 4px; border-radius: 6px; background-color: transparent; color:red;');
      return;
    }
    const [r, g, b] = tint.rgb;
    const rgba = `rgba(${r}, ${g}, ${b}, ${tint.alpha})`;
    this._iconBin.set_style(
      `padding: 2px 4px; border-radius: 12px; background-color: ${rgba}; color:red;`
    );
  }

  // optional: reset back to the default theme icon
  _resetIcon() {
    this._icon.icon_name = 'system-run-symbolic';
    this._iconBin.set_style('padding: 2px 4px; border-radius: 6px; background-color: transparent; color:red;');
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
import { Arrangement, GameSettings, KifuData } from '../core/types';

const SETTINGS_KEY = 'janggi_settings';
const KIFU_LIST_KEY = 'janggi_kifu_list';

export class Storage {
  static saveSettings(settings: GameSettings): void {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  static loadSettings(): GameSettings {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
    // Default settings
    return {
      difficulty: 3,
      soundEnabled: true,
      choArrangement: Arrangement.INNER,
      hanArrangement: Arrangement.INNER,
    };
  }

  static saveKifu(kifu: KifuData): void {
    const list = Storage.loadKifuList();
    const idx = list.findIndex(k => k.id === kifu.id);
    if (idx >= 0) list[idx] = kifu;
    else list.push(kifu);
    localStorage.setItem(KIFU_LIST_KEY, JSON.stringify(list));
    localStorage.setItem(`janggi_kifu_${kifu.id}`, JSON.stringify(kifu));
  }

  static loadKifuList(): KifuData[] {
    const raw = localStorage.getItem(KIFU_LIST_KEY);
    if (raw) return JSON.parse(raw);
    return [];
  }

  static loadKifu(id: string): KifuData | null {
    const raw = localStorage.getItem(`janggi_kifu_${id}`);
    if (raw) return JSON.parse(raw);
    return null;
  }

  static deleteKifu(id: string): void {
    const list = Storage.loadKifuList().filter(k => k.id !== id);
    localStorage.setItem(KIFU_LIST_KEY, JSON.stringify(list));
    localStorage.removeItem(`janggi_kifu_${id}`);
  }
}

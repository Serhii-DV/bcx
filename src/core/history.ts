/// <reference types="chrome" />

import { type Message, MessageType } from './message';
import { Storage } from './storage';

export const BANDCAMP_HISTORY_ENABLED_KEY = '/privacy/bandcamp-history';

export class History {
  static async isEnabled(): Promise<boolean> {
    const storage = new Storage(chrome.storage.local);
    return (await storage.getByKey(BANDCAMP_HISTORY_ENABLED_KEY)) === true;
  }

  static setEnabled(enabled: boolean): Promise<void> {
    return new Storage(chrome.storage.local).setByKey(
      BANDCAMP_HISTORY_ENABLED_KEY,
      enabled,
    );
  }

  static async search(
    query: chrome.history.HistoryQuery,
  ): Promise<chrome.history.HistoryItem[]> {
    if (!(await History.isEnabled())) return [];
    if (typeof chrome !== 'undefined' && chrome.history) {
      return historySearch(query);
    }

    return new Promise((resolve, reject) => {
      const message: Message = { type: MessageType.HISTORY_SEARCH, query };
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          return reject(chrome.runtime.lastError);
        }
        if (response.error) {
          return reject(new Error(response.error));
        }
        resolve(response.results);
      });
    });
  }
}

function historySearch(
  query: chrome.history.HistoryQuery,
): Promise<chrome.history.HistoryItem[]> {
  return new Promise((resolve, reject) => {
    chrome.history.search(query, (results) => {
      if (chrome.runtime.lastError) {
        return reject(chrome.runtime.lastError);
      }
      resolve(results);
    });
  });
}

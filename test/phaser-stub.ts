/**
 * Empty stand-in for the phaser package during unit tests. The logic modules
 * (state, wardrobe, house) import Phaser for type positions only, so this
 * stub never needs any real engine behaviour — it just keeps Node from
 * loading the whole browser-bound engine.
 */
export {};
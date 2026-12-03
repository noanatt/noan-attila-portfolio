'use client';
/**
 * KAMERAROLLE der Besucher: die Fotos, die jemand im Sucher „geschossen“ hat.
 * Der Sucher füllt sie, der Kontaktbereich zeigt sie als Kontaktbogen.
 * Sie bleibt für die Dauer des Besuchs erhalten (sessionStorage), auch beim
 * Wechsel auf andere Seiten. Ohne Speicher (privates Fenster) funktioniert sie trotzdem.
 */
import { useSyncExternalStore } from 'react';
import { allPhotos, type Photo } from '@/content/photos';

const KEY = 'noan-camera-roll';
const EMPTY: Photo[] = [];

let shots: Photo[] | null = null;
const listeners = new Set<() => void>();

function load(): Photo[] {
  if (shots) return shots;
  shots = EMPTY;
  try {
    const ids: string[] = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    const found = ids.map((id) => allPhotos.find((p) => p.id === id)).filter((p): p is Photo => Boolean(p));
    if (found.length) shots = found;
  } catch {
    /* kein Speicher – leer beginnen */
  }
  return shots;
}

export function addShot(photo: Photo) {
  shots = [...load(), photo];
  try {
    sessionStorage.setItem(KEY, JSON.stringify(shots.map((p) => p.id)));
  } catch {
    /* egal */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Alle Aufnahmen dieses Besuchs, älteste zuerst */
export function useCameraRoll(): Photo[] {
  return useSyncExternalStore(subscribe, load, () => EMPTY);
}

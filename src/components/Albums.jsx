import React, { useMemo } from 'react';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { pair } from '../content.js';
import Bi from './Bi.jsx';
import { BookCover } from './Book.jsx';
import { MapCover, useRoads } from './MapSheet.jsx';
import { buildMap, road } from '../lib/map.js';

function Map({ photos, config }) {
  const map = useMemo(() => buildMap(config, photos), [photos, config]);
  return <MapCover map={map} roads={useRoads(map, road)} />;
}

export default function Albums({ albums, photosOf, viewOf, maps, onOpen }) {
  const filled = albums.filter(a => photosOf(a.id).length), empty = albums.filter(a => !photosOf(a.id).length);
  const books = filled.filter(a => viewOf(a) !== 'plain'), plain = filled.filter(a => viewOf(a) === 'plain');
  return (
    <section className="section albums" id="ky-niem">
      <header className="section-head reveal">
        <h2><Bi en={<>The <em>memories</em></>} vi="Những kỷ niệm" /></h2>
      </header>
      {books.map(album => (
        <button className="feature reveal" key={album.id} onClick={e => onOpen(album, e.currentTarget.querySelector('.cover'))}>
          <span className="feature-book">{viewOf(album) === 'map' ? <Map photos={photosOf(album.id)} config={maps[album.slug]} /> : <BookCover title={album.title} />}</span>
          <span className="feature-text">
            <strong><Bi {...pair(album.title)} /></strong>
            <span><Bi {...pair(album.description)} /></span>
            <span className="button button-gold"><span className="two">{viewOf(album) === 'map' ? <Bi en="Unfold the map" vi={`Mở bản đồ, ${photosOf(album.id).length} tấm ảnh`} /> : <Bi en="Open the book" vi={`Mở sách, ${photosOf(album.id).length} tấm ảnh`} />}</span></span>
          </span>
        </button>
      ))}
      {plain.length > 0 && (
        <div className={`album-grid count-${Math.min(plain.length, 3)}`}>
          {plain.map(album => {
            const list = photosOf(album.id), cover = album.cover_path || list[0].storage_path;
            return (
              <button className="album reveal" key={album.id} onClick={() => onOpen(album)}>
                <span className="album-cover"><img src={sizedUrl(cover, 960)} alt="" loading="lazy" decoding="async" onError={fallbackToOriginal(cover)} /></span>
                <strong><Bi {...pair(album.title)} /></strong>
                <span><Bi {...pair(album.description)} /></span>
                <span className="album-count"><Bi en={list.length === 1 ? '1 photo' : `${list.length} photos`} vi={`${list.length} ảnh`} /></span>
              </button>
            );
          })}
        </div>
      )}
      {empty.length > 0 && (
        <div className="soon reveal">
          <p><Bi en="To be continued" vi="Còn viết tiếp" /></p>
          <ul>{empty.map(album => <li key={album.id}><strong><Bi {...pair(album.title)} /></strong><span><Bi {...pair(album.description)} /></span></li>)}</ul>
        </div>
      )}
    </section>
  );
}

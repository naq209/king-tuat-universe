import React from 'react';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { pair } from '../content.js';
import Bi from './Bi.jsx';
import { Shine, Specks } from './Light.jsx';
import { BookCover } from './Book.jsx';
import { SkyCover } from './NightSky.jsx';
import { CameraCover } from './Camera.jsx';
import { PartyCover } from './Party.jsx';
import { MapCover } from './MapSheet.jsx';

const words = {
  book: n => ['Open the book', `Mở sách, ${n} tấm ảnh`],
  map: n => (n ? ['Unfold the map', `Mở bản đồ, ${n} tấm ảnh`] : ['Try the sample map', 'Mở bản đồ thử']),
  sky: n => (n ? ['Look up', `Ngước nhìn trời, ${n} tấm ảnh`] : ['Try the sample sky', 'Xem bầu trời thử']),
  camera: n => (n ? ['Pick up the camera', `Cầm máy lên, ${n} tấm ảnh`] : ['Try the sample roll', 'Chụp thử một cuộn']),
  party: n => (n ? ['Come to the table', `Vào bàn tiệc, ${n} tấm ảnh`] : ['Try the sample party', 'Mở bàn tiệc thử']),
};
function Cover({ kind, album, photos }) {
  const count = photos.length;
  if (kind === 'camera') return <CameraCover slug={album.slug} photos={photos} />;
  if (kind === 'party') return <PartyCover slug={album.slug} />;
  if (kind === 'map') return <MapCover slug={album.slug} />;
  if (kind === 'sky') return <SkyCover slug={album.slug} count={count || 12} />;
  return <BookCover title={album.title} slug={album.slug} />;
}

export default function Albums({ albums, photosOf, viewOf, tried, onOpen }) {
  // Once someone has tried a sample, its album appears here too.
  const has = a => photosOf(a.id).length > 0 || tried.includes(a.slug);
  const filled = albums.filter(has), empty = albums.filter(a => !has(a));
  const books = filled.filter(a => viewOf(a) !== 'plain'), plain = filled.filter(a => viewOf(a) === 'plain');
  return (
    <section className="section albums" id="ky-niem">
      <Specks />
      <header className="section-head reveal">
        <h2><Bi en={<>The <em>memories</em></>} vi="Những kỷ niệm" /></h2>
      </header>
      {books.map(album => (
        <button className="feature reveal" key={album.id} onClick={() => onOpen(album)}>
          <span className="feature-book"><span className="mat"><Shine glints /></span><Cover kind={viewOf(album)} album={album} photos={photosOf(album.id)} /></span>
          <span className="feature-text">
            <strong><Bi {...pair(album.title)} /></strong>
            <span><Bi {...pair(album.description)} /></span>
            <span className="button button-gold"><span className="two">{(([en, vi]) => <Bi en={en} vi={vi} />)(words[viewOf(album)](photosOf(album.id).length))}</span></span>
          </span>
        </button>
      ))}
      {plain.length > 0 && (
        <div className={`album-grid count-${Math.min(plain.length, 3)}`}>
          {plain.map(album => {
            const list = photosOf(album.id), cover = album.cover_path || list[0].storage_path;
            return (
              <button className="album reveal" key={album.id} onClick={() => onOpen(album)}>
                <span className="album-cover"><img src={sizedUrl(cover, 960)} alt="" loading="lazy" decoding="async" onError={fallbackToOriginal(cover)} /><Shine /></span>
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
          <ul>{empty.map(album => <li key={album.id}><i className="peg" /><strong><Bi {...pair(album.title)} /></strong><span><Bi {...pair(album.description)} /></span></li>)}</ul>
        </div>
      )}
    </section>
  );
}

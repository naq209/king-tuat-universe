import React from 'react';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { BookCover } from './Book.jsx';

export default function Albums({ albums, photosOf, isBook, onOpen, total }) {
  const filled = albums.filter(a => photosOf(a.id).length), empty = albums.filter(a => !photosOf(a.id).length);
  const books = filled.filter(isBook), plain = filled.filter(a => !isBook(a));
  return (
    <section className="section albums" id="ky-niem">
      <header className="section-head reveal">
        <h2>Những <em>kỷ niệm</em></h2>
        <p>{total ? `${total} tấm ảnh đang được cất ở đây.` : 'Mỗi album là một chương nhỏ trong câu chuyện của tụi mình.'}</p>
      </header>
      {books.map(album => (
        <button className="feature reveal" key={album.id} onClick={e => onOpen(album, e.currentTarget.querySelector('.cover'))}>
          <span className="feature-book"><BookCover title={album.title} /></span>
          <span className="feature-text">
            <strong>{album.title}</strong>
            <span>{album.description}</span>
            <span className="feature-count">{photosOf(album.id).length} tấm ảnh dán tay</span>
            <span className="button button-gold">Mở cuốn sách</span>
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
                <strong>{album.title}</strong>
                <span>{album.description}</span>
                <span className="album-count">{list.length} ảnh</span>
              </button>
            );
          })}
        </div>
      )}
      {empty.length > 0 && (
        <div className="soon reveal">
          <p>Sắp có</p>
          <ul>{empty.map(album => <li key={album.id}><strong>{album.title}</strong><span>{album.description}</span></li>)}</ul>
        </div>
      )}
    </section>
  );
}

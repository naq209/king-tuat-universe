// Every line on the public site is written twice: English first, Vietnamese beside it.
export const STORIES = {
  who: {
    en: 'Who are we?', vi: 'Chúng mình là ai',
    pages: [
      { en: 'We are King Tuất.', vi: 'Chúng mình là King Tuất.',
        bodyEn: 'Thirteen people, each with a story of their own. Somehow our paths crossed, and ordinary days became something worth keeping.',
        bodyVi: 'Mười ba con người, mỗi người một câu chuyện. Rồi những lối đi gặp nhau, và ngày thường bỗng trở thành điều đáng gìn giữ.' },
      { en: 'Not just a group.', vi: 'Hơn cả một nhóm bạn.',
        bodyEn: 'We are the laughter that arrives unexpectedly, the familiar faces in a crowded room, and the memories that still feel close no matter where life takes us.',
        bodyVi: 'Là tiếng cười đến bất chợt, là gương mặt thân quen giữa chốn đông người, là những kỷ niệm vẫn thật gần dù cuộc sống đưa mỗi người đi đâu.' },
      { en: 'A little world of our own.', vi: 'Một thế giới nhỏ của riêng mình.',
        bodyEn: 'This space is a small archive of the moments, places, celebrations, and quiet hours that made our friendship what it is.',
        bodyVi: 'Nơi đây lưu lại những khoảnh khắc, những chốn đã qua, những ngày vui và cả những giờ lặng yên đã làm nên tình bạn này.' },
      { en: 'Thirteen souls. One story.', vi: 'Mười ba con người. Một câu chuyện.',
        bodyEn: 'Different paths, one unforgettable story. And every one of us belongs in it.',
        bodyVi: 'Lối đi khác nhau, câu chuyện là một. Và ai trong chúng mình cũng có một trang ở đó.' },
    ],
  },
  begin: {
    en: 'How it all began', vi: 'Câu chuyện bắt đầu',
    pages: [
      { en: 'It began with a meeting.', vi: 'Bắt đầu từ một lần gặp gỡ.',
        bodyEn: 'Every story has a first page. Ours began when thirteen separate lives found themselves sharing the same little corner of the world.',
        bodyVi: 'Câu chuyện nào cũng có trang đầu tiên. Trang đầu của chúng mình là khi mười ba cuộc đời riêng cùng chung một góc nhỏ.' },
      { en: 'Then came the moments.', vi: 'Rồi những khoảnh khắc tìm đến.',
        bodyEn: 'Conversations turned into inside jokes. Ordinary afternoons became adventures. Small occasions became celebrations.',
        bodyVi: 'Lời chuyện trò thành câu đùa chỉ chúng mình hiểu. Buổi chiều bình thường thành một chuyến đi. Dịp nhỏ cũng hóa ngày vui lớn.' },
      { en: 'And the years kept moving.', vi: 'Và năm tháng cứ thế trôi.',
        bodyEn: 'Places changed, routines shifted, and new chapters arrived. But the moments we made together stayed with us.',
        bodyVi: 'Nơi chốn đổi thay, nhịp sống khác đi, những chương mới lần lượt mở ra. Nhưng những gì đã có cùng nhau thì vẫn ở lại.' },
      { en: 'This is where we keep them.', vi: 'Tất cả được gìn giữ ở đây.',
        bodyEn: 'Not to hold time still, but to remember how it felt. Welcome to the story of King Tuất.',
        bodyVi: 'Không phải để níu thời gian, mà để nhớ mình đã từng cảm thấy thế nào. Chào mừng bạn đến với King Tuất.' },
    ],
  },
};

// Vietnamese for the English lines already stored with the albums and members.
const VIETNAMESE = {
  'Random Moments': 'Những khoảnh khắc tình cờ',
  'The unexpected, the unforgettable.': 'Chẳng hẹn trước, mà nhớ mãi.',
  'Us at Graduation': 'Ngày chúng mình tốt nghiệp',
  'Caps in the air, memories everywhere.': 'Mũ tung lên trời, kỷ niệm ở khắp nơi.',
  'Little Adventures': 'Những chuyến đi nhỏ',
  'Somewhere together is always the best place.': 'Nơi đẹp nhất là nơi có nhau.',
  'Late Night Talks': 'Chuyện lúc nửa đêm',
  'One more story before we call it a night.': 'Thêm một câu chuyện nữa rồi hẵng ngủ.',
  'The Celebrations': 'Những ngày vui',
  'Every reason to laugh, every reason to stay.': 'Có bao lý do để cười, và để ở lại.',
  'A story of their own': 'Một câu chuyện rất riêng',
  'One of a kind': 'Chỉ có một trên đời',
  'The quiet confidence': 'Lặng lẽ mà tự tin',
  'Made of little wonders': 'Góp từ những điều kỳ diệu nhỏ',
  'Always in the frame': 'Khung hình nào cũng có mặt',
  'A little bit of magic': 'Một chút phép màu',
  'The golden hour soul': 'Tâm hồn của giờ nắng vàng',
  'Born to stand out': 'Sinh ra để khác biệt',
  'A different perspective': 'Một góc nhìn khác',
  'Unwritten chapters': 'Những chương chưa viết',
  'A timeless presence': 'Nét đẹp không theo thời gian',
  'The art of being you': 'Nghệ thuật được là chính mình',
  'Forever part of the story': 'Mãi là một phần câu chuyện',
};
// Text typed in admin can carry both languages as "English | Tiếng Việt".
export function pair(text) {
  const [en, vi] = String(text || '').split('|').map(part => part.trim());
  return { en, vi: vi || VIETNAMESE[en] || '' };
}

export const FALLBACK_ALBUMS = [
  { id: 'demo-1', title: 'Random Moments', slug: 'random-moments', description: 'The unexpected, the unforgettable.' },
  { id: 'demo-2', title: 'Us at Graduation', slug: 'us-at-graduation', description: 'Caps in the air, memories everywhere.' },
];
export const FALLBACK_MEMBERS = Array.from({ length: 13 }, (_, i) => ({ name: `Member ${String(i + 1).padStart(2, '0')}`, role: '', image: '' }));

// Seats that still carry the sample name and a stock portrait.
export const isEmptySeat = m => /^Member \d+$/.test(m.name) && (!m.image || m.image.includes('images.unsplash.com'));
export const memberPhoto = m => (m.image && !m.image.includes('images.unsplash.com') ? m.image : '');

export const STORIES = {
  who: {
    label: 'Tụi mình là ai?', overline: 'Đôi lời về tụi mình',
    pages: [
      { title: 'Tụi mình là King Tuất.', body: 'Mười ba đứa, mỗi đứa một câu chuyện riêng. Chẳng hiểu sao lại gặp nhau, rồi những ngày bình thường bỗng thành thứ đáng giữ lại.' },
      { title: 'Không chỉ là một nhóm.', body: 'Là tiếng cười đến lúc chẳng ai ngờ, là gương mặt quen giữa đám đông, là những kỷ niệm vẫn thấy gần dù mỗi đứa đi một ngả.' },
      { title: 'Một thế giới nhỏ.', body: 'Chỗ này cất lại những khoảnh khắc, những nơi đã qua, những bữa vui và cả những giờ ngồi im cạnh nhau.' },
      { title: 'Mười ba người. Một câu chuyện.', body: 'Đường đi khác nhau, nhưng chuyện thì chung. Và đứa nào cũng có phần trong đó.' },
    ],
  },
  begin: {
    label: 'Chuyện bắt đầu', overline: 'Ngày đầu tiên',
    pages: [
      { title: 'Bắt đầu từ một lần gặp.', body: 'Câu chuyện nào cũng có trang đầu. Của tụi mình là lúc mười ba cuộc sống riêng tình cờ chung một góc nhỏ.' },
      { title: 'Rồi kỷ niệm kéo đến.', body: 'Mấy câu chuyện phiếm thành trò đùa riêng. Buổi chiều bình thường thành chuyến đi. Dịp nhỏ xíu cũng thành tiệc.' },
      { title: 'Năm tháng cứ thế trôi.', body: 'Chỗ ở đổi, lịch sinh hoạt đổi, chương mới mở ra. Nhưng những gì đã có với nhau thì vẫn ở lại.' },
      { title: 'Và tụi mình cất nó ở đây.', body: 'Không phải để giữ thời gian đứng yên, mà để nhớ cảm giác lúc đó. Chào mừng đến với King Tuất.' },
    ],
  },
};

export const FALLBACK_ALBUMS = [
  { id: 'demo-1', title: 'Random Moments', slug: 'random-moments', description: 'The unexpected, the unforgettable.' },
  { id: 'demo-2', title: 'Us at Graduation', slug: 'us-at-graduation', description: 'Caps in the air, memories everywhere.' },
];
export const FALLBACK_MEMBERS = Array.from({ length: 13 }, (_, i) => ({ name: `Member ${String(i + 1).padStart(2, '0')}`, role: '', image: '' }));

// Seats that still carry the sample name and a stock portrait.
export const isEmptySeat = m => /^Member \d+$/.test(m.name) && (!m.image || m.image.includes('images.unsplash.com'));
export const memberPhoto = m => (m.image && !m.image.includes('images.unsplash.com') ? m.image : '');

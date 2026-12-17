import type { KanaItem } from '../types';

export const HIRAGANA_BASIC: KanaItem[] = [
  // Row A
  { char: 'あ', romaji: 'a', script: 'hiragana', row: 'a', col: 0, subtype: 'basic', visualCue: 'Quả táo (Apple) có cuống chữ thập', mnemonic: 'Nét cong phía dưới giống quả táo (A-pple), bên trên là cành chữ thập.', confusableWith: ['お'], confusableTip: 'あ có nét cong vòng xuống ở giữa và không có dấu phẩy rời bên phải như お.' },
  { char: 'い', romaji: 'i', script: 'hiragana', row: 'a', col: 1, subtype: 'basic', visualCue: 'Hai con lươn (ii)', mnemonic: 'Hai nét đứng cạnh nhau, nét trái dài có móc, nét phải ngắn hơn — giống hai con lươn đang bơi.' },
  { char: 'う', romaji: 'u', script: 'hiragana', row: 'a', col: 2, subtype: 'basic', visualCue: 'Người cúi lưng kêu "Ú!"', mnemonic: 'Giống người bị gõ nhẹ vào đầu nên cúi cong lưng kêu "U!" — đọc tròn môi nhẹ, không chu môi mạnh như tiếng Việt.', pronunciationTip: 'Môi thả lỏng, gần như không chu tròn (unrounded /ɯ/).' },
  { char: 'え', romaji: 'e', script: 'hiragana', row: 'a', col: 3, subtype: 'basic', visualCue: 'Chim lạ (Exotic bird)', mnemonic: 'Một nét phẩy trên đầu và thân chữ Z mềm mại bên dưới, như chú chim đang đứng một chân.' },
  { char: 'お', romaji: 'o', script: 'hiragana', row: 'a', col: 4, subtype: 'basic', visualCue: 'Người đánh golf hô "Ồ!"', mnemonic: 'Cây gậy đánh quả bóng tròn (O) bay lên, dấu phẩy bên phải là bóng bay đi.', confusableWith: ['あ'], confusableTip: 'お có dấu phẩy nhỏ tách rời ở góc trên bên phải.' },

  // Row KA
  { char: 'か', romaji: 'ka', script: 'hiragana', row: 'ka', col: 0, subtype: 'basic', visualCue: 'Lưỡi kiếm chém "Ka!"', mnemonic: 'Nét cong và nét sổ như lưỡi kiếm cắt phăng khúc gỗ, có nét phẩy nhỏ văng ra bên phải.' },
  { char: 'き', romaji: 'ki', script: 'hiragana', row: 'ka', col: 1, subtype: 'basic', visualCue: 'Chiếc chìa khóa (Key)', mnemonic: 'Hai gạch ngang là răng chìa khóa, thân sổ chéo và phần tay cầm vòng bên dưới (Key → Ki).', confusableWith: ['さ'], confusableTip: 'き có 2 nét ngang, còn さ chỉ có 1 nét ngang.' },
  { char: 'く', romaji: 'ku', script: 'hiragana', row: 'ka', col: 2, subtype: 'basic', visualCue: 'Mỏ chim cu kêu "Cu cu"', mnemonic: 'Một nét gấp góc duy nhất giống mỏ chú chim cu (Ku) đang há ra.' },
  { char: 'け', romaji: 'ke', script: 'hiragana', row: 'ka', col: 3, subtype: 'basic', visualCue: 'Thùng gỗ (Keg)', mnemonic: 'Bên trái là vách thẳng đứng, bên phải là chữ thập uốn cong như vòi của thùng gỗ.' },
  { char: 'こ', romaji: 'ko', script: 'hiragana', row: 'ka', col: 4, subtype: 'basic', visualCue: 'Hai con cá chép (Koi)', mnemonic: 'Hai nét cong song song trên dưới như hai con cá Koi bơi ngược chiều nhau.' },

  // Row SA
  { char: 'さ', romaji: 'sa', script: 'hiragana', row: 'sa', col: 0, subtype: 'basic', visualCue: 'Sake / Nụ cười lệch', mnemonic: 'Giống chữ き nhưng chỉ có 1 nét ngang — như chiếc chén rượu Sake.', confusableWith: ['き', 'ち'], confusableTip: 'さ nghiêng sang phải và mở bên trái; ち thẳng hơn và bụng mở sang phải.' },
  { char: 'し', romaji: 'shi', script: 'hiragana', row: 'sa', col: 1, subtype: 'basic', visualCue: 'Cái lưỡi câu cá (She fishes)', mnemonic: 'Một nét sổ xuống rồi móc cong lên bên phải như lưỡi câu cá.', pronunciationTip: 'Đọc là "shi" (nhẹ hơn "s" nặng tiếng Việt, gần giống "xi" mềm).' },
  { char: 'す', romaji: 'su', script: 'hiragana', row: 'sa', col: 2, subtype: 'basic', visualCue: 'Sợi mì xoắn (Swing)', mnemonic: 'Nét ngang, sổ xuống thắt nút tròn ở giữa rồi rủ đuôi sang trái.' },
  { char: 'せ', romaji: 'se', script: 'hiragana', row: 'sa', col: 3, subtype: 'basic', visualCue: 'Cái ghế (Seat)', mnemonic: 'Ba nét tạo hình dáng người đang ngồi trên ghế (Se-at).' },
  { char: 'そ', romaji: 'so', script: 'hiragana', row: 'sa', col: 4, subtype: 'basic', visualCue: 'Đường khâu zíc-zắc (Sew)', mnemonic: 'Một nét liền vẽ đường zíc-zắc rồi vòng chữ C như mũi kim khâu (Sew → So).' },

  // Row TA
  { char: 'た', romaji: 'ta', script: 'hiragana', row: 'ta', col: 0, subtype: 'basic', visualCue: 'Chữ "ta" viết cách điệu', mnemonic: 'Bên trái giống chữ "t", bên phải là chữ こ giống chữ "a" mở rộng → đọc ngay "ta"!' },
  { char: 'ち', romaji: 'chi', script: 'hiragana', row: 'ta', col: 1, subtype: 'basic', visualCue: 'Số 5 đang cười "Chi-zu!"', mnemonic: 'Nhìn gần giống số 5 có nét ngang xuyên qua đầu.', pronunciationTip: 'Đọc là "chi" (không đọc là "ti").', confusableWith: ['さ'], confusableTip: 'ち giống số 5 phình bụng sang bên phải.' },
  { char: 'つ', romaji: 'tsu', script: 'hiragana', row: 'ta', col: 2, subtype: 'basic', visualCue: 'Con sóng thần (Tsunami)', mnemonic: 'Một nét cong cuộn tròn như ngọn sóng thần Tsunami đang ập tới.', pronunciationTip: 'Ghép âm /t/ + /s/ nhẹ, bật hơi từ đầu lưỡi chạm lợi trên.' },
  { char: 'て', romaji: 'te', script: 'hiragana', row: 'ta', col: 3, subtype: 'basic', visualCue: 'Cái đuôi chó (Tail)', mnemonic: 'Một nét ngang rồi uốn cong xuống như chữ T gãy đuôi (Te).' },
  { char: 'と', romaji: 'to', script: 'hiragana', row: 'ta', col: 4, subtype: 'basic', visualCue: 'Ngón chân bị dằm (Toe)', mnemonic: 'Nét nhỏ cắm vào phần cong như cái dằm cắm vào ngón chân (Toe → To).' },

  // Row NA
  { char: 'な', romaji: 'na', script: 'hiragana', row: 'na', col: 0, subtype: 'basic', visualCue: 'Nút thắt (Knot)', mnemonic: 'Chữ thập bên trái, dấu phẩy trên và nút thắt vòng nhỏ bên dưới (K-not → Na).' },
  { char: 'に', romaji: 'ni', script: 'hiragana', row: 'na', col: 1, subtype: 'basic', visualCue: 'Đầu gối (Knee)', mnemonic: 'Một nét thẳng bên trái là cẳng chân, hai nét cong bên phải giống xương bánh chè đầu gối (Knee → Ni).' },
  { char: 'ぬ', romaji: 'nu', script: 'hiragana', row: 'na', col: 2, subtype: 'basic', visualCue: 'Đũa gắp mì (Noodles)', mnemonic: 'Như đôi đũa cuộn sợi mì (Noodles) có một vòng nút thắt ở đuôi.', confusableWith: ['め'], confusableTip: 'ぬ có vòng thắt nút (đuôi xoăn) ở cuối nét 2, còn め kết thúc trơn.' },
  { char: 'ね', romaji: 'ne', script: 'hiragana', row: 'na', col: 3, subtype: 'basic', visualCue: 'Con mèo (Neko) cuộn đuôi', mnemonic: 'Cột đứng bên trái và thân mèo cuộn tròn có đuôi thắt nút giống ぬ.', confusableWith: ['れ', 'わ'], confusableTip: 'ね có nút thắt vòng ở đuôi; れ hất ngược lên; わ cong tròn không nút.' },
  { char: 'の', romaji: 'no', script: 'hiragana', row: 'na', col: 4, subtype: 'basic', visualCue: 'Biển báo cấm (No!)', mnemonic: 'Một nét xoay tròn giống biển báo cấm có gạch chéo — cực kỳ dễ nhớ vì xuất hiện khắp nơi!' },

  // Row HA
  { char: 'は', romaji: 'ha', script: 'hiragana', row: 'ha', col: 0, subtype: 'basic', visualCue: 'Chữ H + a cười "Ha ha"', mnemonic: 'Nét đứng bên trái và hình chữ H có nút thắt nhỏ bên dưới.', confusableWith: ['ほ'], confusableTip: 'は chỉ có 1 nét ngang bên phải; ほ có 2 nét ngang và đầu nét đứng không nhô lên khỏi nét ngang trên.' },
  { char: 'ひ', romaji: 'hi', script: 'hiragana', row: 'ha', col: 1, subtype: 'basic', visualCue: 'Miệng cười "Hi hi"', mnemonic: 'Một nét võng xuống như nụ cười toe toét "Hi hi!".' },
  { char: 'ふ', romaji: 'fu', script: 'hiragana', row: 'ha', col: 2, subtype: 'basic', visualCue: 'Núi Phú Sĩ (Fuji)', mnemonic: 'Đỉnh núi ở giữa và hai sườn dốc đối xứng hai bên — biểu tượng núi Fuji.', pronunciationTip: 'Thổi nhẹ luồng khí giữa hai môi (không cắn môi dưới như chữ F tiếng Anh).' },
  { char: 'へ', romaji: 'he', script: 'hiragana', row: 'ha', col: 3, subtype: 'basic', visualCue: 'Đỉnh đồi hướng lên trời (Heaven)', mnemonic: 'Một nét nhô lên rồi thoai thoải xuống — giống hệt chữ Katakana ヘ!' },
  { char: 'ほ', romaji: 'ho', script: 'hiragana', row: 'ha', col: 4, subtype: 'basic', visualCue: 'Chữ は đội thêm mũ', mnemonic: 'Giống は nhưng thêm một nét ngang trên đầu (2 tầng mái nhà — Ho-me).', confusableWith: ['は'], confusableTip: 'ほ có 2 gạch ngang bên phải.' },

  // Row MA
  { char: 'ま', romaji: 'ma', script: 'hiragana', row: 'ma', col: 0, subtype: 'basic', visualCue: 'Mẹ (Mama) ôm con', mnemonic: 'Hai nét ngang xuyên qua nét đứng có nút thắt ở chân.', confusableWith: ['も'], confusableTip: 'ま có nút thắt ở chân; も cong như lưỡi câu và không có nút thắt.' },
  { char: 'み', romaji: 'mi', script: 'hiragana', row: 'ma', col: 1, subtype: 'basic', visualCue: 'Số 21 (Ai 21 tuổi? Me!)', mnemonic: 'Nét 1 giống số 2 uốn lượn, nét 2 gạch chéo xuống như số 1 → "21 là Mi!".' },
  { char: 'む', romaji: 'mu', script: 'hiragana', row: 'ma', col: 2, subtype: 'basic', visualCue: 'Bò kêu "Moo!"', mnemonic: 'Đầu bò với vòng mũi tròn, đuôi cong lên và một chấm phẩy phía trên bên phải.' },
  { char: 'め', romaji: 'me', script: 'hiragana', row: 'ma', col: 3, subtype: 'basic', visualCue: 'Đôi mắt (Me = 目)', mnemonic: 'Hình bầu dục giống con mắt — khác với ぬ vì không có nút thắt ở đuôi.', confusableWith: ['ぬ'], confusableTip: 'め gọn gàng, đuôi thả tự do không cuộn nút.' },
  { char: 'も', romaji: 'mo', script: 'hiragana', row: 'ma', col: 4, subtype: 'basic', visualCue: 'Lưỡi câu thêm mồi (More)', mnemonic: 'Lưỡi câu し gắn thêm 2 con giun ngang để câu được nhiều cá hơn (Mo-re).', confusableWith: ['ま'], confusableTip: 'Thứ tự nét đặc biệt: viết nét cong dọc trước, rồi mới gạch 2 nét ngang!' },

  // Row YA
  { char: 'や', romaji: 'ya', script: 'hiragana', row: 'ya', col: 0, subtype: 'basic', visualCue: 'Con bò Tây Tạng (Yak)', mnemonic: 'Nét cong tạo sừng và lưng bò Yak, có một nét phẩy nhỏ và nét chéo chống đỡ.' },
  { char: 'ゆ', romaji: 'yu', script: 'hiragana', row: 'ya', col: 2, subtype: 'basic', visualCue: 'Con cá bơi trong suối nước nóng (Yu)', mnemonic: 'Hình con cá tròn trịa bị nét sổ chia dọc — ký hiệu ゆ thường thấy trên rèm phòng tắm onsen.' },
  { char: 'よ', romaji: 'yo', script: 'hiragana', row: 'ya', col: 4, subtype: 'basic', visualCue: 'Dây Yo-yo', mnemonic: 'Nét ngang ngắn trên nét đứng và vòng tròn ở đáy giống con quay Yo-yo đang treo dây.' },

  // Row RA
  { char: 'ら', romaji: 'ra', script: 'hiragana', row: 'ra', col: 0, subtype: 'basic', visualCue: 'Con thỏ (Rabbit)', mnemonic: 'Đôi tai nhỏ phía trên và lưng thỏ cong tròn ngồi phía dưới.', pronunciationTip: 'Âm R tiếng Nhật là âm vỗ nhẹ (đầu lưỡi chạm nhanh lên lợi trên, lai giữa R và L).' },
  { char: 'り', romaji: 'ri', script: 'hiragana', row: 'ra', col: 1, subtype: 'basic', visualCue: 'Cây lau sậy bên sông (Reed / River)', mnemonic: 'Hai nét đứng: nét trái ngắn có móc nhẹ, nét phải dài và uốn vào trong.' },
  { char: 'る', romaji: 'ru', script: 'hiragana', row: 'ra', col: 2, subtype: 'basic', visualCue: 'Số 3 cầm viên Ruby', mnemonic: 'Giống số 3 có cuộn một vòng tròn nhỏ (viên Ruby) ở cuối đuôi.', confusableWith: ['ろ'], confusableTip: 'る có vòng tròn nhỏ ở cuối; ろ mở trơn như số 3.' },
  { char: 'れ', romaji: 're', script: 'hiragana', row: 'ra', col: 3, subtype: 'basic', visualCue: 'Đá chân hất lên (Re-lease)', mnemonic: 'Nét đứng bên trái, nét phải vòng sang rồi đá hất nhẹ ra ngoài.', confusableWith: ['ね', 'わ'], confusableTip: 'れ đá đuôi hướng lên trên ra ngoài.' },
  { char: 'ろ', romaji: 'ro', script: 'hiragana', row: 'ra', col: 4, subtype: 'basic', visualCue: 'Số 3 trơn (Road)', mnemonic: 'Giống số 3 viết một nét liền, không có vòng tròn như る.', confusableWith: ['る'], confusableTip: 'ろ không có vòng tròn ở đuôi.' },

  // Row WA / N
  { char: 'わ', romaji: 'wa', script: 'hiragana', row: 'wa', col: 0, subtype: 'basic', visualCue: 'Con thiên nga trắng (White swan)', mnemonic: 'Cột thẳng đứng và cánh cong mềm mại khép vào trong.', confusableWith: ['ね', 'れ'], confusableTip: 'わ khép cong vào trong, không thắt nút (ね) và không đá ra ngoài (れ).' },
  { char: 'を', romaji: 'wo (o)', script: 'hiragana', row: 'wa', col: 4, subtype: 'basic', visualCue: 'Người đứng trên ván trượt (Whoa!)', mnemonic: 'Chủ yếu dùng làm trợ từ tân ngữ trực tiếp, phát âm hiện đại là "o".', pronunciationTip: 'Trong tiếng Nhật hiện đại phát âm giống お ("o").' },
  { char: 'ん', romaji: 'n', script: 'hiragana', row: 'n', col: 0, subtype: 'basic', visualCue: 'Chữ "n" viết tay', mnemonic: 'Nhìn giống hệt chữ "n" thường viết nghiêng! Là phụ âm đứng riêng duy nhất trong tiếng Nhật.', pronunciationTip: 'Tự tính thành 1 phách (mora) riêng biệt; trước p/b/m đọc khép môi thành "m".' },
];

export const KATAKANA_BASIC: KanaItem[] = [
  // Row A
  { char: 'ア', romaji: 'a', script: 'katakana', row: 'a', col: 0, subtype: 'basic', visualCue: 'Lưỡi rìu (Axe)', mnemonic: 'Hai nét sắc cạnh tạo thành hình lưỡi rìu (A-xe).' },
  { char: 'イ', romaji: 'i', script: 'katakana', row: 'a', col: 1, subtype: 'basic', visualCue: 'Bộ Nhân đứng (亻)', mnemonic: 'Giống bộ Nhân đứng trong chữ Hán — đứng thẳng như chữ I.' },
  { char: 'ウ', romaji: 'u', script: 'katakana', row: 'a', col: 2, subtype: 'basic', visualCue: 'Chữ う góc cạnh có mái', mnemonic: 'Giống chữ Hiragana う được vẽ vuông vức hơn với một nét thẳng nhỏ trên đỉnh.', confusableWith: ['ワ'], confusableTip: 'ウ có nét sổ ngắn trên đỉnh đầu; ワ phẳng đầu không có nét đỉnh.' },
  { char: 'エ', romaji: 'e', script: 'katakana', row: 'a', col: 3, subtype: 'basic', visualCue: 'Cửa thang máy (Elevator)', mnemonic: 'Hình chữ I hoa lớn giống hai thanh ray cửa thang máy (E-levator).' },
  { char: 'オ', romaji: 'o', script: 'katakana', row: 'a', col: 4, subtype: 'basic', visualCue: 'Ca sĩ Opera giơ tay', mnemonic: 'Nét ngang, nét sổ có móc và nét phẩy chéo — như người hát Opera giang tay.' },

  // Row KA
  { char: 'カ', romaji: 'ka', script: 'katakana', row: 'ka', col: 0, subtype: 'basic', visualCue: 'Chữ か bỏ dấu phẩy', mnemonic: 'Giống hệt Hiragana か nhưng sắc cạnh hơn và bỏ dấu phẩy bên phải (giống chữ 力).' },
  { char: 'キ', romaji: 'ki', script: 'katakana', row: 'ka', col: 1, subtype: 'basic', visualCue: 'Phần răng của chìa khóa き', mnemonic: 'Lấy đúng phần trên của Hiragana き: 2 gạch ngang và 1 nét chéo.' },
  { char: 'ク', romaji: 'ku', script: 'katakana', row: 'ka', col: 2, subtype: 'basic', visualCue: 'Đuôi chim công / số 7 nghiêng', mnemonic: 'Một nét phẩy nhỏ bên trái và nét gập như số 7.', confusableWith: ['ケ', 'タ', 'ワ'], confusableTip: 'ク không có gạch ngang dài như ケ và không có nét chấm trong bụng như タ.' },
  { char: 'ケ', romaji: 'ke', script: 'katakana', row: 'ka', col: 3, subtype: 'basic', visualCue: 'Chữ K nghiêng', mnemonic: 'Nét phẩy bên trái, gạch ngang trên đầu và nét rũ từ giữa xuống.', confusableWith: ['ク'], confusableTip: 'ケ có 3 nét rõ rệt với thanh ngang dài ở trên.' },
  { char: 'コ', romaji: 'ko', script: 'katakana', row: 'ka', col: 4, subtype: 'basic', visualCue: 'Hai góc vuông (Corner)', mnemonic: 'Góc vuông mở sang bên trái — góc (Co-rner) đọc là Ko.', confusableWith: ['ユ'], confusableTip: 'コ có đáy bằng với cạnh trên; ユ có đáy dài nhô hẳn ra hai bên.' },

  // Row SA
  { char: 'サ', romaji: 'sa', script: 'katakana', row: 'sa', col: 0, subtype: 'basic', visualCue: 'Cá hồi (Salmon) xiên que', mnemonic: 'Thanh ngang xuyên qua 2 cột đứng, cột bên phải dài và cong về trái.' },
  { char: 'シ', romaji: 'shi', script: 'katakana', row: 'sa', col: 1, subtype: 'basic', visualCue: 'Mặt cười nghiêng nhìn lên (She smiles)', mnemonic: '2 dấu phẩy xếp dọc bên trái + nét hất TỪ DƯỚI LÊN TRÊN (hướng ngang).', confusableWith: ['ツ', 'ソ', 'ン'], confusableTip: 'CỰC QUAN TRỌNG: シ có 2 chấm xếp DỌC và nét 3 hất TỪ DƯỚI LÊN (giống Hiragana し).' },
  { char: 'ス', romaji: 'su', script: 'katakana', row: 'sa', col: 2, subtype: 'basic', visualCue: 'Người trượt tuyết (Ski / Super)', mnemonic: 'Nét gập chéo rồi chống thêm một chân về bên phải như người đang trượt tuyết.' },
  { char: 'セ', romaji: 'se', script: 'katakana', row: 'sa', col: 3, subtype: 'basic', visualCue: 'Chữ せ viết gọn', mnemonic: 'Phiên bản 2 nét vuông vức của Hiragana せ.' },
  { char: 'ソ', romaji: 'so', script: 'katakana', row: 'sa', col: 4, subtype: 'basic', visualCue: 'Kim chỉ rơi từ trên xuống', mnemonic: '1 nét phẩy ngắn ở trên + 1 nét dài kéo TỪ TRÊN XUỐNG.', confusableWith: ['ン', 'ツ', 'シ'], confusableTip: 'ソ có nét phẩy dựng đứng hơn và nét 2 kéo TỪ TRÊN XUỐNG DƯỚI (ngược với ン hất từ dưới lên).' },

  // Row TA
  { char: 'タ', romaji: 'ta', script: 'katakana', row: 'ta', col: 0, subtype: 'basic', visualCue: 'Chữ ク thêm nét gạch ở giữa (Taco)', mnemonic: 'Giống ク nhưng có thêm một nét chấm nhỏ cắt ngang ở giữa.', confusableWith: ['ク'], confusableTip: 'タ có 3 nét (thêm nét giữa); ク chỉ có 2 nét.' },
  { char: 'チ', romaji: 'chi', script: 'katakana', row: 'ta', col: 1, subtype: 'basic', visualCue: 'Cổ vũ viên (Cheerleader)', mnemonic: 'Nét mái nghiêng ở trên, thanh ngang ở giữa và nét sổ cong xuống — giống chữ 千 (nghìn).' },
  { char: 'ツ', romaji: 'tsu', script: 'katakana', row: 'ta', col: 2, subtype: 'basic', visualCue: 'Mặt cười nhìn xuống (Two eyes)', mnemonic: '2 nét phẩy xếp NGANG ở hàng trên + nét dài kéo TỪ TRÊN XUỐNG DƯỚI.', confusableWith: ['シ', 'ソ', 'ン'], confusableTip: 'ツ có 2 chấm xếp NGANG trên đỉnh và nét 3 kéo XUỐNG (ngược hẳn với シ).' },
  { char: 'テ', romaji: 'te', script: 'katakana', row: 'ta', col: 3, subtype: 'basic', visualCue: 'Cột điện thoại (Telephone pole)', mnemonic: 'Hai thanh ngang (trên ngắn, dưới dài) và một cột đứng hơi cong ở chân.' },
  { char: 'ト', romaji: 'to', script: 'katakana', row: 'ta', col: 4, subtype: 'basic', visualCue: 'Cột gỗ Totem', mnemonic: 'Một cột thẳng đứng và một nhánh ngắn chỉ sang phải.' },

  // Row NA
  { char: 'ナ', romaji: 'na', script: 'katakana', row: 'na', col: 0, subtype: 'basic', visualCue: 'Sừng bò / Con dao (Knife)', mnemonic: 'Một nét ngang và một nét sổ cong về trái — như dấu cộng mềm.' },
  { char: 'ニ', romaji: 'ni', script: 'katakana', row: 'na', col: 1, subtype: 'basic', visualCue: 'Số 2 (Ni = 二)', mnemonic: 'Giống hệt chữ Kanji 二 (nhị = số 2), đọc là Ni!' },
  { char: 'ヌ', romaji: 'nu', script: 'katakana', row: 'na', col: 2, subtype: 'basic', visualCue: 'Đôi đũa gắp mì cắt chéo', mnemonic: 'Giống ス nhưng nét chéo thứ 2 cắt xuyên qua thân nét 1.' },
  { char: 'ネ', romaji: 'ne', script: 'katakana', row: 'na', col: 3, subtype: 'basic', visualCue: 'Tổ chim trên cây (Nest)', mnemonic: 'Giống bộ Thị (礻) — có chấm đỉnh, nét gập, thân đứng và nhánh phải.' },
  { char: 'ノ', romaji: 'no', script: 'katakana', row: 'na', col: 4, subtype: 'basic', visualCue: 'Gạch chéo biển cấm の', mnemonic: 'Đúng 1 nét phẩy dài chéo từ trên phải xuống dưới trái — rút gọn của の!' },

  // Row HA
  { char: 'ハ', romaji: 'ha', script: 'katakana', row: 'ha', col: 0, subtype: 'basic', visualCue: 'Mái nhà / Chữ 八 (Bát)', mnemonic: 'Hai nét tách ra hai bên như ria mép cười "Ha ha" hoặc chữ 八.' },
  { char: 'ヒ', romaji: 'hi', script: 'katakana', row: 'ha', col: 1, subtype: 'basic', visualCue: 'Gót giày (Heel)', mnemonic: 'Gạch ngang nhỏ bên phải rồi nét đứng uốn sang ngang ở đáy.' },
  { char: 'フ', romaji: 'fu', script: 'katakana', row: 'ha', col: 2, subtype: 'basic', visualCue: 'Đường cong số 7', mnemonic: 'Một nét ngang rồi kéo cong chéo xuống trái.', confusableWith: ['ラ', 'ワ', 'ヲ'], confusableTip: 'フ chỉ có 1 nét; ワ có thêm nét sổ trái; ラ có thêm gạch ngang trên đỉnh.' },
  { char: 'ヘ', romaji: 'he', script: 'katakana', row: 'ha', col: 3, subtype: 'basic', visualCue: 'Giống hệt Hiragana へ', mnemonic: 'Gần như giống hệt Hiragana へ, chỉ hơi góc cạnh hơn.' },
  { char: 'ホ', romaji: 'ho', script: 'katakana', row: 'ha', col: 4, subtype: 'basic', visualCue: 'Cây thánh giá (Holy cross)', mnemonic: 'Chữ thập đứng giữa và hai chấm cân xứng hai bên chân.' },

  // Row MA
  { char: 'マ', romaji: 'ma', script: 'katakana', row: 'ma', col: 0, subtype: 'basic', visualCue: 'Mặt nạ (Mask) / Vòng tay mẹ', mnemonic: 'Nét ngang gập chéo xuống rồi chấm nối ở đuôi.' },
  { char: 'ミ', romaji: 'mi', script: 'katakana', row: 'ma', col: 1, subtype: 'basic', visualCue: 'Ba tên lửa (Three missiles)', mnemonic: 'Ba nét phẩy song song hơi dốc xuống về bên phải.' },
  { char: 'ム', romaji: 'mu', script: 'katakana', row: 'ma', col: 2, subtype: 'basic', visualCue: 'Mũi bò hình tam giác', mnemonic: 'Hình tam giác khuyết cạnh phải như cái mõm bò kêu "Moo!".' },
  { char: 'メ', romaji: 'me', script: 'katakana', row: 'ma', col: 3, subtype: 'basic', visualCue: 'Vết sẹo chữ X trên mắt (Me)', mnemonic: 'Nét phẩy dài bị một nét chéo ngắn cắt ngang như chữ X.' },
  { char: 'モ', romaji: 'mo', script: 'katakana', row: 'ma', col: 4, subtype: 'basic', visualCue: 'Chữ も vuông vức', mnemonic: 'Hai nét ngang và một nét gập vuông ôm lấy — rất giống Hiragana も.' },

  // Row YA
  { char: 'ヤ', romaji: 'ya', script: 'katakana', row: 'ya', col: 0, subtype: 'basic', visualCue: 'Chữ や cắt gọn', mnemonic: 'Phiên bản 2 nét góc cạnh của Hiragana や.' },
  { char: 'ユ', romaji: 'yu', script: 'katakana', row: 'ya', col: 2, subtype: 'basic', visualCue: 'Ống kính tàu ngầm (U-boat)', mnemonic: 'Góc vuông trên và một đường đáy dài kê bên dưới.', confusableWith: ['コ'], confusableTip: 'ユ có đường đáy nhô hẳn sang hai bên.' },
  { char: 'ヨ', romaji: 'yo', script: 'katakana', row: 'ya', col: 4, subtype: 'basic', visualCue: 'Chữ E viết ngược', mnemonic: 'Ba nét ngang nối bởi cột dọc bên phải như chữ E ngược.' },

  // Row RA
  { char: 'ラ', romaji: 'ra', script: 'katakana', row: 'ra', col: 0, subtype: 'basic', visualCue: 'Chữ フ đội thêm mũ', mnemonic: 'Một nét ngang nhỏ trên đỉnh và chữ フ ở dưới (Ra-men).', confusableWith: ['フ', 'ヲ'], confusableTip: 'ラ có 1 gạch ngang nhỏ phía trên chữ フ.' },
  { char: 'リ', romaji: 'ri', script: 'katakana', row: 'ra', col: 1, subtype: 'basic', visualCue: 'Giống Hiragana り thẳng hơn', mnemonic: 'Hai nét đứng song song, nét phải dài và uốn nhẹ về trái.' },
  { char: 'ル', romaji: 'ru', script: 'katakana', row: 'ra', col: 2, subtype: 'basic', visualCue: 'Rễ cây (Roots)', mnemonic: 'Nét trái uốn sang trái, nét phải gập hất lên như đôi chân rễ cây.' },
  { char: 'レ', romaji: 're', script: 'katakana', row: 'ra', col: 3, subtype: 'basic', visualCue: 'Nửa phải của chữ ル', mnemonic: 'Một nét sổ xuống rồi hất thẳng lên trên bên phải như dấu tick.' },
  { char: 'ロ', romaji: 'ro', script: 'katakana', row: 'ra', col: 4, subtype: 'basic', visualCue: 'Ô vuông chữ Khẩu (口)', mnemonic: 'Hình vuông đóng kín 4 cạnh (Ro-bot / Road block).' },

  // Row WA / N
  { char: 'ワ', romaji: 'wa', script: 'katakana', row: 'wa', col: 0, subtype: 'basic', visualCue: 'Ly rượu vang (Wine glass)', mnemonic: 'Nét sổ ngắn bên trái + chữ フ ở bên phải.', confusableWith: ['ウ', 'フ'], confusableTip: 'ワ đầu phẳng, không có chỏm nhỏ ở đỉnh như ウ.' },
  { char: 'ヲ', romaji: 'wo (o)', script: 'katakana', row: 'wa', col: 4, subtype: 'basic', visualCue: 'Chữ ラ có thêm thanh giữa', mnemonic: 'Hai thanh ngang cắt liền bởi đường cong xuống (hiếm gặp trong thực tế).' },
  { char: 'ン', romaji: 'n', script: 'katakana', row: 'n', col: 0, subtype: 'basic', visualCue: 'Mắt nháy nhìn lên (One-eyed N)', mnemonic: '1 dấu phẩy nằm ngang bên trái + nét dài hất TỪ DƯỚI LÊN TRÊN.', confusableWith: ['ソ', 'シ', 'ツ'], confusableTip: 'ン hất TỪ DƯỚI LÊN (giống シ có 2 chấm), còn ソ kéo TỪ TRÊN XUỐNG (giống ツ có 2 chấm).' },
];

export const DAKUTEN_ROWS = [
  { label: 'G (が / ガ)', h: [['が','ga'],['ぎ','gi'],['ぐ','gu'],['げ','ge'],['ご','go']], k: [['ガ','ga'],['ギ','gi'],['グ','gu'],['ゲ','ge'],['ゴ','go']] },
  { label: 'Z (ざ / ザ)', h: [['ざ','za'],['じ','ji'],['ず','zu'],['ぜ','ze'],['ぞ','zo']], k: [['ザ','za'],['ジ','ji'],['ズ','zu'],['ゼ','ze'],['ゾ','zo']] },
  { label: 'D (だ / ダ)', h: [['だ','da'],['ぢ','ji'],['づ','zu'],['で','de'],['ど','do']], k: [['ダ','da'],['ヂ','ji'],['ヅ','zu'],['デ','de'],['ド','do']] },
  { label: 'B (ば / バ)', h: [['ば','ba'],['び','bi'],['ぶ','bu'],['べ','be'],['ぼ','bo']], k: [['バ','ba'],['ビ','bi'],['ブ','bu'],['ベ','be'],['ボ','bo']] },
  { label: 'P (ぱ / パ)', h: [['ぱ','pa'],['ぴ','pi'],['ぷ','pu'],['ぺ','pe'],['ぽ','po']], k: [['パ','pa'],['ピ','pi'],['プ','pu'],['ペ','pe'],['ポ','po']] },
];

export const YOON_ROWS = [
  { label: 'K', h: [['きゃ','kya'],['きゅ','kyu'],['きょ','kyo']], k: [['キャ','kya'],['キュ','kyu'],['キョ','kyo']] },
  { label: 'S', h: [['しゃ','sha'],['しゅ','shu'],['しょ','sho']], k: [['シャ','sha'],['シュ','shu'],['ショ','sho']] },
  { label: 'C', h: [['ちゃ','cha'],['ちゅ','chu'],['ちょ','cho']], k: [['チャ','cha'],['チュ','chu'],['チョ','cho']] },
  { label: 'N', h: [['にゃ','nya'],['にゅ','nyu'],['にょ','nyo']], k: [['ニャ','nya'],['ニュ','nyu'],['ニョ','nyo']] },
  { label: 'H', h: [['ひゃ','hya'],['ひゅ','hyu'],['ひょ','hyo']], k: [['ヒャ','hya'],['ヒュ','hyu'],['ヒョ','hyo']] },
  { label: 'M', h: [['みゃ','mya'],['みゅ','myu'],['みょ','myo']], k: [['ミャ','mya'],['ミュ','myu'],['ミョ','myo']] },
  { label: 'R', h: [['りゃ','rya'],['りゅ','ryu'],['りょ','ryo']], k: [['リャ','rya'],['リュ','ryu'],['リョ','ryo']] },
  { label: 'G', h: [['ぎゃ','gya'],['ぎゅ','gyu'],['ぎょ','gyo']], k: [['ギャ','gya'],['ギュ','gyu'],['ギョ','gyo']] },
  { label: 'J', h: [['じゃ','ja'],['じゅ','ju'],['じょ','jo']], k: [['ジャ','ja'],['ジュ','ju'],['ジョ','jo']] },
  { label: 'B', h: [['びゃ','bya'],['びゅ','byu'],['びょ','byo']], k: [['ビャ','bya'],['ビュ','byu'],['ビョ','byo']] },
  { label: 'P', h: [['ぴゃ','pya'],['ぴゅ','pyu'],['ぴょ','pyo']], k: [['ピャ','pya'],['ピュ','pyu'],['ピョ','pyo']] },
];

export const CONFUSABLE_GROUPS = [
  {
    id: 'shi-tsu-so-n',
    title: 'Bộ tứ "huyền thoại" Katakana: シ / ツ / ソ / ン',
    chars: ['シ', 'ツ', 'ソ', 'ン'],
    script: 'katakana' as const,
    rule: 'Nhìn hướng của nét dài cuối cùng: シ (shi) và ン (n) có nét nhỏ xếp DỌC & nét dài HẤT TỪ DƯỚI LÊN. Ngược lại, ツ (tsu) và ソ (so) có nét nhỏ xếp NGANG trên đỉnh & nét dài KÉO TỪ TRÊN XUỐNG.',
  },
  {
    id: 'nu-me',
    title: 'Cặp song sinh Hiragana: ぬ / め',
    chars: ['ぬ', 'め'],
    script: 'hiragana' as const,
    rule: 'ぬ (nu — Noodles) có vòng thắt nút tròn nhỏ ở đuôi; め (me — Mắt) kết thúc bằng đường cong mở trơn.',
  },
  {
    id: 'wa-re-ne',
    title: 'Bộ ba cột thẳng: わ / れ / ね',
    chars: ['わ', 'れ', 'ね'],
    script: 'hiragana' as const,
    rule: 'Nhìn phần đuôi bên phải: わ (wa) khép cong vào trong; れ (re) đá hất ra ngoài; ね (ne — Neko) thắt nút tròn như đuôi mèo.',
  },
  {
    id: 'ru-ro',
    title: 'Cặp số 3: る / ろ',
    chars: ['る', 'ろ'],
    script: 'hiragana' as const,
    rule: 'る (ru — Ruby) có cuộn một viên ngọc tròn ở đáy; ろ (ro) để mở trơn.',
  },
  {
    id: 'ha-ho',
    title: 'Một mái vs Hai mái: は / ほ',
    chars: ['は', 'ほ'],
    script: 'hiragana' as const,
    rule: 'は (ha) có 1 gạch ngang bên phải; ほ (ho) có 2 gạch ngang và đầu nét sổ không chọc lên khỏi mái trên.',
  },
  {
    id: 'a-o',
    title: 'Dễ nhầm khi đọc nhanh: あ / お',
    chars: ['あ', 'お'],
    script: 'hiragana' as const,
    rule: 'お (o) có dấu phẩy tách rời ở góc trên bên phải; あ (a) không có chấm rời.',
  },
  {
    id: 'ku-ke-ta-wa-u',
    title: 'Nhóm góc nhọn Katakana: ク / ケ / タ / ワ / ウ',
    chars: ['ク', 'ケ', 'タ', 'ワ', 'ウ'],
    script: 'katakana' as const,
    rule: 'ク (ku) 2 nét trơn → thêm chấm giữa thành タ (ta) → mở rộng ngang thành ケ (ke). ワ (wa) đầu phẳng → thêm chỏm đỉnh thành ウ (u).',
  },
];

export const PHONETICS_GUIDES = [
  {
    id: 'long-vowel',
    title: 'Trường âm (長音 — Chōon)',
    jpSample: 'おばさん (cô) ≠ おばあさん (bà)',
    summary: 'Kéo dài đúng gấp đôi thời lượng (2 phách/mora). Nếu đọc ngắn sẽ đổi hoàn toàn nghĩa của từ.',
    rules: [
      'Hiragana: cột A + あ, cột I + い, cột U + う, cột E + い (thường) hoặc え, cột O + う (thường) hoặc お.',
      'Katakana: luôn dùng dấu gạch nối ngang ー (ví dụ: コーヒー kōhī = cà phê).',
    ],
  },
  {
    id: 'sokuon',
    title: 'Âm ngắt (促音 — っ / ッ nhỏ)',
    jpSample: 'きて (hãy đến) ≠ きって (con tem)',
    summary: 'Chữ っ/ッ nhỏ không đọc thành "tsu" mà tạo ra một nhịp ngắt im lặng đúng 1 phách trước phụ âm kế tiếp.',
    rules: [
      'Gấp đôi phụ âm đi sau: きって (kitte), がっこう (gakkō = trường học), カップ (kappu = cái cốc).',
      'Mẹo: đếm đều 1 nhịp vỗ tay cho mỗi chữ, kể cả っ nhỏ: き - っ - て (3 nhịp).',
    ],
  },
  {
    id: 'pitch-accent',
    title: 'Trọng âm Cao–Thấp (Pitch Accent kiểu OJAD)',
    jpSample: 'はし: [L-H] cây cầu ≠ [H-L] đôi đũa',
    summary: 'Tiếng Nhật không nhấn mạnh âm lượng như tiếng Anh mà thay đổi CAO ĐỘ (Cao/Thấp) giữa các phách.',
    rules: [
      'Quy tắc vàng Tokyo: phách 1 và phách 2 LUÔN khác cao độ (hoặc Cao–Thấp, hoặc Thấp–Cao).',
      'Khi cao độ đã tụt xuống một lần trong từ thì sẽ không tăng trở lại trong cùng từ đó.',
      '4 mẫu chính: Heiban (Phẳng: L-H-H-H), Atamadaka (Đầu cao: H-L-L), Nakadaka (Giữa cao: L-H-L), Odaka (Đuôi cao rồi tụt ở trợ từ).',
    ],
  },
];

export const ALL_BASIC_KANA: KanaItem[] = [...HIRAGANA_BASIC, ...KATAKANA_BASIC];

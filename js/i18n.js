/* =========================================================
   PAST THE WAR · languages (English / Tiếng Việt)
   English lives in the page itself. This file holds the Vietnamese, paired with the
   English it replaces, the way gettext does: to correct a translation, edit its pair.
   A string with no pair stays in English (I18N.missing() lists them).
   ========================================================= */
const I18N = (() => {
  const PAIRS = [
    /* ---------- start screen ---------- */
    ["Past the War", "Past the War"],
    ["An interactive graphic novel", "Tiểu thuyết đồ họa tương tác"],
    ["Loading", "Đang tải"],
    ["Click to begin", "Nhấn để bắt đầu"],
    ["Tap to begin", "Chạm để bắt đầu"],
    ["This story uses sound<br>Headphones are recommended", "Câu chuyện có âm thanh<br>Nên dùng tai nghe"],
    ["or read without sound", "hoặc đọc không có âm thanh"],
    ["Scroll to move through the story · about 15 minutes", "Cuộn để đi qua câu chuyện · khoảng 15 phút"],

    /* ---------- controls ---------- */
    ["Sound", "Âm thanh"],
    ["Auto scroll", "Tự cuộn"],
    ["Full screen", "Toàn màn hình"],
    ["Story controls", "Điều khiển câu chuyện"],
    ["Chapters", "Các chương"],
    ["Chapter", "Chương"],
    ["Prologue", "Mở đầu"],
    ["E", "V"],                                   // the epilogue's mark on the chapter rail
    ["Panel", "Tranh"],
    ["View panel:", "Xem tranh:"],
    ["illustration", "tranh minh họa"],
    ["Close", "Đóng"],
    ["Swipe to look around", "Vuốt để xem xung quanh"],

    /* ---------- prologue: the rain ---------- */
    ["The Rain", "Mưa"],
    ['<span class="place">Vĩnh Linh · North of the 17th parallel</span>Summer, 1967.',
     '<span class="place">Vĩnh Linh · Phía bắc vĩ tuyến 17</span>Mùa hè năm 1967.'],
    ["It always began like rain.", "Lần nào cũng bắt đầu như một cơn mưa."],
    ["First a hiss, very high in the clouds, like rice poured onto a drum.",
     "Trước tiên là một tiếng rít, rất cao trên tầng mây, như ai đổ gạo lên mặt trống."],
    ["We never heard them coming. They flew ten kilometres up, so high that it seemed the sky itself was coming apart.",
     "Chúng tôi chưa bao giờ nghe thấy chúng đến. Chúng bay cao mười cây số, cao đến nỗi tưởng như chính bầu trời đang vỡ ra."],
    ["In my memory they are enormous. In my dreams they still are.",
     "Trong ký ức tôi, chúng khổng lồ. Trong những giấc mơ của tôi, chúng vẫn thế."],
    ["Looking up: three bombers release long strings of bombs that fall like rain.",
     "Nhìn từ dưới lên: ba chiếc máy bay ném bom thả những chuỗi bom dài, rơi như mưa."],
    ["The water in the paddy began to jump. Not with rain.",
     "Nước trên ruộng bắt đầu nảy lên. Không phải vì mưa."],
    ["Tuấn found me in the field. He didn't say a word.<br>He just picked me up and ran.",
     "Anh Tuấn tìm thấy tôi ngoài đồng. Anh không nói một lời.<br>Anh chỉ bế thốc tôi lên và chạy."],
    ["A boy runs along a paddy dike with his little sister on his back as bombs fall behind them.",
     "Một cậu bé cõng em gái chạy dọc bờ ruộng trong khi bom rơi phía sau."],
    ["Má was already at the mouth of the tunnel, screaming our names into the noise.",
     "Má đã đứng ở miệng hầm, gào tên chúng tôi giữa tiếng gầm rú."],
    ["I remember the ground leaping under his feet. I remember counting his breaths, because I couldn't count the bombs.",
     "Tôi nhớ mặt đất chồm lên dưới chân anh. Tôi nhớ mình đếm từng hơi thở của anh, vì tôi không đếm nổi những quả bom."],
    ["The earth", "Mặt đất"],
    ["stood up.", "đứng dậy."],
    ["A line of explosions marches across the rice fields beside the village.",
     "Một dãy vụ nổ dàn hàng tiến qua cánh đồng lúa cạnh làng."],
    ["They walked across our village like a giant taking steps.",
     "Chúng bước ngang qua làng tôi như một gã khổng lồ đang sải bước."],
    ["Then the rain stopped.", "Rồi mưa tạnh."],
    ["A small girl stands at the rim of an enormous water-filled bomb crater.",
     "Một bé gái đứng bên miệng một hố bom khổng lồ đầy nước."],
    ["The morning after", "Sáng hôm sau"],
    ["In the morning, the paddy where I had been standing was a lake.",
     "Buổi sáng, thửa ruộng nơi tôi đã đứng trở thành một cái hồ."],
    ["I was nine years old. It was the first time I understood that the sky could kill you.",
     "Năm ấy tôi chín tuổi. Đó là lần đầu tiên tôi hiểu rằng bầu trời có thể giết người."],
    ["<b>Operation Arc Light, 1965–1973.</b> American B-52 bombers flew in cells of three. A single B-52D could carry 108 bombs. Flying above 30,000 feet, they were usually neither seen nor heard from the ground before the bombs arrived.",
     "<b>Chiến dịch Arc Light, 1965–1973.</b> Máy bay ném bom B-52 của Mỹ bay theo tốp ba chiếc. Một chiếc B-52D có thể mang 108 quả bom. Bay ở độ cao trên 9.000 mét, chúng thường không bị nhìn thấy hay nghe thấy từ mặt đất cho đến khi bom rơi xuống."],

    /* ---------- title ---------- */
    ["Vietnam 1954–1975: An Interactive History<br>Told in ink, rain and memory",
     "Việt Nam 1954–1975: Trải nghiệm lại lịch sử<br>Kể bằng mực, mưa và ký ức"],
    ["a 15 minute experience", "trải nghiệm 15 phút"],

    /* ---------- 1 · the river ---------- */
    ["Chapter 1", "Chương 1"],
    ["The River", "Dòng sông"],
    ["Vĩnh Linh · 1965 · two years earlier", "Vĩnh Linh · 1965 · hai năm trước đó"],
    ["Before the war had a name for us, we had the river.",
     "Trước khi chiến tranh gọi tên chúng tôi, chúng tôi đã có dòng sông."],
    ["Our village sat on the north bank of the Bến Hải. In 1954, men in Geneva drew a line across our country. The line they chose was our river.",
     "Làng tôi nằm bên bờ bắc sông Bến Hải. Năm 1954, những người đàn ông ở Genève vạch một đường ngang qua đất nước tôi. Đường họ chọn chính là dòng sông của chúng tôi."],
    ['<b>Geneva, July 1954.</b> The accords ending the French war in Indochina set a "provisional" military demarcation line at the 17th parallel, along the Bến Hải River. Nationwide elections to reunify Vietnam were promised for 1956. They were never held.',
     '<b>Genève, tháng 7 năm 1954.</b> Hiệp định chấm dứt cuộc chiến tranh của Pháp ở Đông Dương lấy vĩ tuyến 17, dọc sông Bến Hải, làm giới tuyến quân sự "tạm thời". Cuộc tổng tuyển cử thống nhất đất nước được hẹn vào năm 1956. Nó không bao giờ diễn ra.'],
    ["From our bank you could see the other side. The same rice. The same buffalo. The same mothers calling the same children home for dinner.",
     "Từ bờ bên này có thể nhìn thấy bờ bên kia. Cũng lúa ấy. Cũng trâu ấy. Cũng những người mẹ gọi những đứa con về ăn cơm chiều."],
    ["A mother in a conical hat plants rice in a flooded paddy.",
     "Một người mẹ đội nón lá cấy lúa trên thửa ruộng ngập nước."],
    ["Má said the river didn't know it was a border. Neither did the fish.",
     "Má bảo dòng sông đâu biết mình là ranh giới. Cá cũng chẳng biết."],
    ["A teenage boy with messy hair holds a bamboo flute to his lips.",
     "Một cậu thiếu niên tóc rối đưa cây sáo trúc lên môi."],
    ["Tuấn, seventeen", "Tuấn, mười bảy tuổi"],
    ["My brother Tuấn could make a bamboo flute sound like wind moving over the rice.",
     "Anh tôi, Tuấn, thổi cây sáo trúc nghe như gió lướt trên đồng lúa."],
    ["Má wanted him to become a teacher. He wanted to become a poet. I told him he would become nothing, because he never once let me win.",
     "Má muốn anh làm thầy giáo. Anh muốn làm nhà thơ. Tôi bảo anh rồi chẳng làm nên trò trống gì, vì chưa lần nào anh chịu nhường tôi thắng."],
    ["Under a banyan tree, the boy plays his flute while his little sister listens.",
     "Dưới gốc đa, cậu bé thổi sáo, cô em gái ngồi nghe."],
    ["Hear Tuấn play", "Nghe anh Tuấn thổi sáo"],
    ["Tuấn is playing…", "Anh Tuấn đang thổi…"],
    ["Every evening under the banyan, he played until the egrets came home.",
     "Chiều nào dưới gốc đa anh cũng thổi sáo, cho đến khi đàn cò bay về."],
    ["Three children on a dike look up at jets crossing the sky.",
     "Ba đứa trẻ trên bờ đê ngước nhìn những chiếc phản lực bay ngang trời."],
    ["Then, the spring I turned seven, the sky began to hum.",
     "Rồi, mùa xuân năm tôi lên bảy, bầu trời bắt đầu rì rầm."],
    ["<b>March 1965.</b> The United States begins Operation Rolling Thunder, a sustained bombing campaign against North Vietnam that lasts more than three and a half years. Six days later, 3,500 U.S. Marines land at Đà Nẵng: the first American combat troops of the war.",
     "<b>Tháng 3 năm 1965.</b> Mỹ mở chiến dịch Sấm Rền (Rolling Thunder), một chiến dịch ném bom liên tục xuống miền Bắc Việt Nam kéo dài hơn ba năm rưỡi. Sáu ngày sau, 3.500 lính thủy đánh bộ Mỹ đổ bộ lên Đà Nẵng: những đơn vị chiến đấu đầu tiên của Mỹ trong cuộc chiến."],

    /* ---------- 2 · underground ---------- */
    ["Chapter 2", "Chương 2"],
    ["Underground", "Dưới lòng đất"],
    ["1966 – 1967", "1966 – 1967"],
    ["So we went into the earth.", "Thế là chúng tôi chui vào lòng đất."],
    ["The whole village dug: grandmothers, children, the schoolteacher. Basket by basket, we carried the hill away and made rooms where the bombs could not follow.",
     "Cả làng cùng đào: các bà, lũ trẻ, thầy giáo. Từng sọt đất một, chúng tôi khoét rỗng quả đồi, làm thành những căn buồng mà bom không theo vào được."],
    ["<b>Vịnh Mốc, Vĩnh Linh.</b> Villagers dug nearly two kilometres of tunnels by hand, on three levels reaching 23 metres deep. Around sixty families lived inside for years. Seventeen babies were born underground.",
     "<b>Vịnh Mốc, Vĩnh Linh.</b> Dân làng đào bằng tay gần hai cây số địa đạo, gồm ba tầng, sâu tới 23 mét. Khoảng sáu mươi gia đình đã sống trong đó nhiều năm. Mười bảy em bé đã chào đời dưới lòng đất."],
    ["A family huddles around a single oil lamp deep inside an earthen tunnel.",
     "Một gia đình quây quần quanh ngọn đèn dầu duy nhất, sâu trong lòng địa đạo."],
    ["Down there, the bombs were distant thunder, and the dust drifted from the ceiling like slow snow.",
     "Dưới đó, bom chỉ còn là tiếng sấm xa, và bụi lả tả rơi từ trần hầm như tuyết rơi chậm."],
    ["When the ground shook, Tuấn played his flute. <em>Louder than the bombs,</em> he said. It wasn't. I believed him anyway.",
     "Mỗi khi đất rung, anh Tuấn lại thổi sáo. <em>To hơn tiếng bom,</em> anh bảo. Không phải vậy. Nhưng tôi vẫn tin anh."],
    ["On the second level, twelve metres down, Mrs. Lụa gave birth to a boy. She named him Hòa Bình.",
     "Ở tầng hai, sâu mười hai mét, cô Lụa sinh một bé trai. Cô đặt tên con là Hòa Bình."],
    ["<em>Peace.</em>", "<em>Hòa bình.</em>"],
    ["A little girl hugs her knees, her face caught in diagonal light.",
     "Một bé gái ôm gối, gương mặt hứng một vệt sáng xiên."],
    ["Hạnh, nine", "Hạnh, chín tuổi"],
    ["Then came the summer of 1967. You already know that morning.",
     "Rồi mùa hè năm 1967 đến. Bạn đã biết buổi sáng hôm ấy."],
    ["After the crater, Tuấn stopped playing.", "Sau hố bom ấy, anh Tuấn không thổi sáo nữa."],

    /* ---------- 3 · the road ---------- */
    ["Chapter 3", "Chương 3"],
    ["The Road", "Con đường"],
    ["1967 – 1969", "1967 – 1969"],
    ["In the autumn of 1967, my brother put on a green uniform two sizes too big for him.",
     "Mùa thu năm 1967, anh tôi khoác lên người bộ quân phục xanh rộng hơn người anh hai cỡ."],
    ["A young soldier kneels as his sister ties her ribbon around his flute; their mother watches.",
     "Người lính trẻ quỳ xuống cho cô em gái buộc dải ruy băng quanh cây sáo; người mẹ đứng nhìn."],
    ["I tied my hair ribbon around his flute, so he would have to come home to give it back.",
     "Tôi buộc dải ruy băng cột tóc của mình quanh cây sáo của anh, để anh buộc phải trở về mà trả lại."],
    ["He promised to write.", "Anh hứa sẽ viết thư."],
    ["A column of soldiers and porters push loaded bicycles along a jungle trail.",
     "Một đoàn bộ đội và dân công đẩy những chiếc xe đạp thồ dọc con đường mòn xuyên rừng."],
    ["He walked south for months along the Trường Sơn, the road the Americans called the Hồ Chí Minh Trail.",
     "Anh đi bộ vào Nam suốt nhiều tháng dọc dãy Trường Sơn, trên con đường mà người Mỹ gọi là đường mòn Hồ Chí Minh."],
    ["<b>The Trường Sơn road.</b> A web of mountain paths and roads, thousands of kilometres long, winding through Laos and Cambodia. It carried soldiers and supplies south, much of it on foot and by bicycle, under almost constant bombing.",
     "<b>Đường Trường Sơn.</b> Một mạng lưới đường mòn và đường núi dài hàng nghìn cây số, uốn qua Lào và Campuchia. Con đường đưa bộ đội và hàng tiếp tế vào Nam, phần lớn bằng đôi chân và xe đạp thồ, dưới làn bom gần như không ngớt."],
    ["December 1967", "Tháng 12 năm 1967"],
    ["The mountains here are so tall the clouds sleep on them. We walk at night. I count my steps the way you count the seconds between lightning and thunder.<br>Tell Má I am eating. (Mostly rice. Mostly the leeches are eating me.)",
     "Núi ở đây cao đến nỗi mây ngủ trên đỉnh. Bọn anh đi vào ban đêm. Anh đếm bước chân như em vẫn đếm từng giây giữa tia chớp và tiếng sấm.<br>Nói với Má là anh vẫn ăn uống đầy đủ. (Toàn cơm thôi. Mà chủ yếu là vắt nó ăn anh.)"],
    ["August 1968", "Tháng 8 năm 1968"],
    ["Today we crossed a river and I thought of ours. Is the banyan still standing? Don't let the buffalo eat my flute reeds.<br>I am learning to sleep in the rain. Don't laugh. Your ribbon is still on my flute. It is grey now, like everything here.",
     "Hôm nay bọn anh vượt một con sông và anh nhớ sông mình. Cây đa còn đứng đó không em? Đừng để trâu ăn mất bụi trúc làm sáo của anh nhé.<br>Anh đang tập ngủ dưới mưa. Đừng cười. Dải ruy băng của em vẫn buộc trên cây sáo. Giờ nó đã ngả màu xám, như mọi thứ ở đây."],
    ["At night in the rain, a soldier writes in a small notebook by candlelight in his hammock.",
     "Đêm mưa, một người lính nằm võng viết vào cuốn sổ nhỏ bên ánh nến."],
    ["His letters came folded into tiny squares, soft from the rain.",
     "Thư anh gửi về gấp thành những ô vuông nhỏ xíu, mềm oặt vì mưa."],
    ["After the spring of 1969, they didn't come at all.", "Sau mùa xuân năm 1969, thư không về nữa."],

    /* ---------- 4 · the other side ---------- */
    ["Chapter 4", "Chương 4"],
    ["The Other Side", "Bờ bên kia"],
    ["Ohio · 1968", "Ohio · 1968"],
    ["Thirteen thousand kilometres away, another mother was watching another son walk down another road.",
     "Cách đó mười ba nghìn cây số, một người mẹ khác đang dõi theo một người con khác bước đi trên một con đường khác."],
    ["The Vietnamese farewell on the riverbank.", "Cuộc chia tay bên bờ sông ở Việt Nam."],
    ["A mother and a little girl wave goodbye from a farmhouse porch to a young man with a duffel bag.",
     "Từ hiên một ngôi nhà nông trại, người mẹ và bé gái vẫy chào chàng trai trẻ mang túi quân trang."],
    ["Two farewells · the same morning light", "Hai cuộc chia tay · cùng một nắng sớm"],
    ["His name was Thomas Hale. He was nineteen, and had never been further from home than Columbus.",
     "Anh tên là Thomas Hale. Anh mười chín tuổi, và chưa từng đi xa nhà hơn thành phố Columbus."],
    ["His little sister Annie was eight. She gave him her school photograph, so he wouldn't forget her face.",
     "Cô em gái nhỏ Annie của anh lên tám. Cô bé đưa anh tấm ảnh chụp ở trường, để anh không quên gương mặt mình."],
    ["A young American soldier in a muddy foxhole shields a small photograph from the rain.",
     "Một người lính Mỹ trẻ trong hố cá nhân lầy lội che tấm ảnh nhỏ khỏi mưa."],
    ["In the mountains west of Huế, in the spring of 1969, Thomas kept Annie's photograph inside his helmet and looked at it whenever the rain let him.",
     "Trên vùng núi phía tây Huế, mùa xuân năm 1969, Thomas giữ tấm ảnh của Annie trong mũ sắt và lấy ra ngắm mỗi khi mưa cho phép."],
    ["One night, crossing a stream in the dark, he lost it.", "Một đêm, lội qua suối trong bóng tối, anh đánh rơi nó."],
    ["<b>1969.</b> American troop numbers in Vietnam peak at about 543,000. Most were young; many had been drafted.",
     "<b>1969.</b> Quân số Mỹ tại Việt Nam lên đến đỉnh điểm, khoảng 543.000 người. Phần lớn còn rất trẻ; nhiều người bị gọi nhập ngũ theo lệnh quân dịch."],
    ["Portrait of a young soldier in a helmet, rain running down his face.",
     "Chân dung người lính trẻ đội mũ sắt, nước mưa chảy dài trên mặt."],
    ["Thomas, nineteen", "Thomas, mười chín tuổi"],
    ["A night firefight in the jungle: muzzle flashes and tracers in darkness.",
     "Một trận đấu súng ban đêm trong rừng: chớp lửa đầu nòng và đạn vạch đường trong bóng tối."],
    ["The valley caught fire after midnight.", "Quá nửa đêm, thung lũng bốc cháy."],
    ["Two boys who had each promised to come home were somewhere in that dark. Neither of them ever saw the other's face.",
     "Hai chàng trai, ai cũng đã hứa sẽ trở về, đang ở đâu đó trong bóng tối ấy. Chưa ai từng nhìn thấy mặt người kia."],
    ["A hand lifts a battered notebook from the mud; a photograph slides out; a flute lies nearby.",
     "Một bàn tay nhặt cuốn sổ sờn rách lên khỏi bùn; một tấm ảnh trượt ra; cây sáo nằm gần đó."],
    ["Dawn", "Rạng sáng"],
    ["At dawn, in the mud beside the stream, Thomas found a notebook. Next to it lay a bamboo flute, tied with a faded ribbon.",
     "Rạng sáng, trong bùn bên bờ suối, Thomas tìm thấy một cuốn sổ. Bên cạnh là một cây sáo trúc buộc dải ruy băng đã bạc màu."],
    ["When he opened the notebook, a photograph slid out.", "Khi anh mở cuốn sổ, một tấm ảnh trượt ra."],
    ["It was Annie.", "Đó là Annie."],
    ["A creased school photograph of a little girl with pigtails, her chin stuck out.",
     "Tấm ảnh học trò nhàu nát chụp một bé gái tóc tết hai bên, cằm hếch lên."],
    ["Someone on the other side had found her in the stream, and kept her dry.",
     "Ai đó ở bờ bên kia đã vớt cô bé lên từ dòng suối, và giữ cho cô bé khỏi ướt."],

    /* ---------- 5 · waiting ---------- */
    ["Chapter 5", "Chương 5"],
    ["Waiting", "Chờ đợi"],
    ["1969 – 1975", "1969 – 1975"],
    ["A girl sits alone at the end of a wooden jetty, watching the far bank.",
     "Một cô gái ngồi một mình ở cuối bến gỗ, nhìn sang bờ bên kia."],
    ["Every evening I sat at the end of the jetty and watched the far bank, as if Tuấn might come home from the wrong side of the river.",
     "Chiều nào tôi cũng ngồi ở cuối bến, nhìn sang bờ bên kia, như thể anh Tuấn có thể trở về từ phía bờ sông không phải nhà mình."],
    ["A mother lights incense at a family altar holding a photograph of a young soldier.",
     "Người mẹ thắp hương trước bàn thờ gia đình có di ảnh một người lính trẻ."],
    ["Má waited three years before she put his photograph on the altar.", "Má đợi ba năm mới đặt ảnh anh lên bàn thờ."],
    ["She never stopped setting out his bowl.", "Má chưa bao giờ thôi đặt bát cơm cho anh."],
    ["In January 1973, men in Paris signed a peace. In April 1975, the war ended.",
     "Tháng 1 năm 1973, những người đàn ông ở Paris ký một hiệp định hòa bình. Tháng 4 năm 1975, chiến tranh kết thúc."],
    ["Crowds cross a long steel bridge from both banks and embrace in the middle.",
     "Từ hai bờ, đám đông tràn lên cây cầu thép dài và ôm nhau ở giữa cầu."],
    ["People poured across the bridge from both banks. Strangers held each other like family.",
     "Người ta từ hai bờ tràn qua cầu. Những người xa lạ ôm nhau như ruột thịt."],
    ["I ran across too, and searched every face.", "Tôi cũng chạy qua, tìm trong từng gương mặt."],
    ["None of them was his.", "Không ai là anh cả."],
    ["<b>The cost.</b> Estimates of Vietnamese deaths (soldiers and civilians, North and South) range from roughly 1.5 million to more than 3 million. 58,220 Americans died. Hundreds of thousands more died in Laos and Cambodia.",
     "<b>Cái giá.</b> Ước tính số người Việt Nam thiệt mạng (cả quân nhân lẫn dân thường, cả miền Bắc lẫn miền Nam) từ khoảng 1,5 triệu đến hơn 3 triệu người. 58.220 người Mỹ đã chết. Hàng trăm nghìn người khác đã chết ở Lào và Campuchia."],

    /* ---------- 6 · the return ---------- */
    ["Chapter 6", "Chương 6"],
    ["The Return", "Trở về"],
    ["2009", "2009"],
    ["An older man sits alone at a kitchen table at night with the notebook and the flute.",
     "Một người đàn ông lớn tuổi ngồi một mình bên bàn bếp trong đêm, trước cuốn sổ và cây sáo."],
    ["Thomas Hale kept the notebook in a drawer for forty years.", "Thomas Hale cất cuốn sổ trong ngăn kéo suốt bốn mươi năm."],
    ["He couldn't read a word of it. He couldn't throw it away.",
     "Ông không đọc được một chữ nào trong đó. Ông cũng không nỡ vứt nó đi."],
    ["In 2008, his daughter found a translator. On the last written page was a letter my brother never sent.",
     "Năm 2008, con gái ông tìm được một người dịch. Trên trang viết cuối cùng là một lá thư anh tôi chưa bao giờ gửi."],
    // the notebook: the left page is Tuấn's own Vietnamese; the right page is the English translation Thomas read
    ["The last page · translated", "Trang cuối · bản dịch tiếng Anh"],
    ["A creased school photograph of a little girl with pigtails.", "Tấm ảnh học trò nhàu nát chụp một bé gái tóc tết hai bên."],
    ["Weathered hands unwrap a battered notebook from parcel paper; a flute lies beside it.",
     "Đôi bàn tay dạn dày mở lớp giấy gói, lấy ra cuốn sổ sờn rách; cây sáo nằm bên cạnh."],
    ["The parcel came in the rain, in the spring of 2009.", "Gói bưu phẩm đến vào một ngày mưa, mùa xuân năm 2009."],
    ["Inside was my brother's notebook. And his flute, my ribbon still tied around it, faded to the colour of weak tea.",
     "Bên trong là cuốn sổ của anh tôi. Và cây sáo của anh, dải ruy băng của tôi vẫn buộc quanh, đã phai thành màu nước chè loãng."],
    ["An older American man bows and offers the notebook and flute to an older Vietnamese woman.",
     "Một người đàn ông Mỹ lớn tuổi cúi đầu, trao cuốn sổ và cây sáo cho một người phụ nữ Việt Nam lớn tuổi."],
    ["A month later, Thomas came himself. He bowed. I didn't know what to do, so I bowed too.",
     "Một tháng sau, Thomas tự mình đến. Ông cúi chào. Tôi không biết phải làm gì, nên cũng cúi chào lại."],
    ["My brother had asked me to return a photograph to a stranger.", "Anh tôi đã dặn tôi trả lại một tấm ảnh cho một người xa lạ."],
    ["Instead, the stranger came to return my brother.", "Vậy mà chính người xa lạ ấy đã mang anh tôi trở về."],
    ["An older woman holds the old bamboo flute against her chest.", "Người phụ nữ lớn tuổi ôm cây sáo trúc cũ vào ngực."],
    ["Hạnh, fifty-one", "Hạnh, năm mươi mốt tuổi"],

    /* ---------- epilogue · lanterns ---------- */
    ["Epilogue", "Vĩ thanh"],
    ["Lanterns", "Hoa đăng"],
    ["The Bến Hải River · that night", "Sông Bến Hải · đêm hôm ấy"],
    ["Hundreds of paper lanterns drift on a dark river; two old figures sit on the bank.",
     "Hàng trăm chiếc đèn giấy trôi trên dòng sông tối; hai bóng người già ngồi trên bờ."],
    ["That night we set lanterns on the Bến Hải: for Tuấn, and for the boys on Thomas's side who never came home.",
     "Đêm ấy chúng tôi thả hoa đăng trên sông Bến Hải: cho anh Tuấn, và cho những chàng trai bên phía Thomas đã không bao giờ trở về."],
    ["Click the river to light a lantern", "Nhấn vào dòng sông để thả một ngọn đèn"],
    ["Tap the river to light a lantern", "Chạm vào dòng sông để thả một ngọn đèn"],
    ["Or write a name to remember…", "Hoặc viết tên để tưởng nhớ…"],
    ["A name to remember", "Một cái tên để tưởng nhớ"],
    ["Release", "Thả đèn"],
    ["lanterns on the river", "ngọn đèn trên sông"],
    ["An old bomb crater has become a lotus pond; a girl flies a kite; a woman plays the flute under the banyan.",
     "Hố bom cũ đã thành ao sen; một bé gái thả diều; một người phụ nữ thổi sáo dưới gốc đa."],
    ["Vĩnh Linh, today", "Vĩnh Linh, hôm nay"],
    ["The crater where I stood in 1967 is a lotus pond now.", "Hố bom nơi tôi đứng năm 1967 giờ đã thành ao sen."],
    ["Every evening I play Tuấn's flute by the river. Badly. He would laugh at me.",
     "Chiều nào tôi cũng thổi cây sáo của anh Tuấn bên bờ sông. Dở tệ. Anh mà nghe chắc sẽ cười tôi."],
    ["The river remembers.<br>So must we.", "Dòng sông còn nhớ.<br>Chúng ta cũng phải nhớ."],
    ["After the war", "Sau chiến tranh"],
    ["Hạnh, Tuấn and Thomas are invented. The history around them is not. Veterans and families on both sides have spent decades returning diaries, letters and photographs carried away from the battlefield. Some of those journeys took forty years.",
     "Hạnh, Tuấn và Thomas là nhân vật hư cấu. Lịch sử quanh họ thì không. Các cựu chiến binh và gia đình ở cả hai phía đã dành hàng chục năm để trao trả những cuốn nhật ký, lá thư và tấm ảnh bị mang đi từ chiến trường. Có những hành trình kéo dài bốn mươi năm."],
    ["Quảng Trị province, which includes Vĩnh Linh, remains among the places most contaminated by unexploded ordnance in the world. Since 1975, bombs and mines left from the war have killed or injured more than 100,000 people across Vietnam. Hundreds of thousands of Vietnamese soldiers, and around 1,500 Americans, are still listed as missing.",
     "Tỉnh Quảng Trị, nơi có Vĩnh Linh, vẫn là một trong những vùng bị ô nhiễm bom mìn và vật liệu chưa nổ nặng nề nhất thế giới. Từ năm 1975, bom mìn sót lại sau chiến tranh đã làm hơn 100.000 người trên khắp Việt Nam thiệt mạng hoặc bị thương. Hàng trăm nghìn quân nhân Việt Nam và khoảng 1.500 người Mỹ vẫn còn trong danh sách mất tích."],
    ["A work of fiction inspired by real histories", "Một câu chuyện hư cấu lấy cảm hứng từ những lịch sử có thật"],
    ["Begin again", "Xem lại từ đầu"],
  ];

  // elements whose inner HTML is the text; attributes that carry text
  const TEXT = [
    ".narr p", ".seq-cap", ".shout span", ".panel .cap", ".fact", ".card .num", ".card h2", ".card .when",
    ".title-card .credits", ".title-card .scrollhint > span", ".diptych-cap", ".letter .date", ".letter .body",
    ".book-caption", ".panel .play span", "[data-lantern-hint]", ".lantern-ui button", ".lantern-ui .count-label",
    ".final", ".post h3", ".post p", ".credits-roll p", ".again span", "#hud .toggle:not([data-i18n-skip]) > span", ".lb-hint",
    ".gate-top span", ".gate-load > span:first-child", "[data-start-label]", ".gate-phones > span", ".gate-alt", ".gate-foot",
  ].join(",");
  const ATTRS = ["alt", "aria-label", "placeholder"];

  const norm = s => String(s).replace(/\s+/g, " ").replace(/\s*<br\s*\/?>\s*/gi, "<br>").trim();
  const VI = new Map(PAIRS.map(([en, vi]) => [norm(en), vi]));
  const html0 = new WeakMap(), attr0 = new WeakMap();   // each element's English, read once from the page
  let lang = "en";
  // labels the scripts write themselves (panel buttons, the chapter rail) are left to them
  const skip = el => el.closest("[data-i18n-skip]") || el.matches(".panel, #chapters button");

  const tr = en => (lang === "vi" ? VI.get(norm(en)) ?? en : en);

  function apply(next) {
    lang = next === "vi" ? "vi" : "en";
    document.documentElement.lang = lang;
    document.querySelectorAll(TEXT).forEach(el => {
      if (!html0.has(el)) html0.set(el, el.innerHTML);
      el.innerHTML = tr(html0.get(el));
    });
    document.querySelectorAll(ATTRS.map(a => `[${a}]`).join(",")).forEach(el => {
      if (skip(el)) return;
      let o = attr0.get(el);
      if (!o) { o = {}; ATTRS.forEach(a => { const v = el.getAttribute(a); if (v) o[a] = v; }); attr0.set(el, o); }
      for (const a in o) el.setAttribute(a, tr(o[a]));
    });
  }

  // for checking the page: English strings on it that have no Vietnamese pair
  function missing() {
    const out = new Set();
    document.querySelectorAll(TEXT).forEach(el => { const en = norm(html0.get(el) ?? el.innerHTML); if (en && !VI.has(en)) out.add(en); });
    document.querySelectorAll(ATTRS.map(a => `[${a}]`).join(",")).forEach(el => {
      if (skip(el)) return;
      const o = attr0.get(el) || {}; ATTRS.forEach(a => { const v = o[a] ?? el.getAttribute(a); if (v && !VI.has(norm(v))) out.add(`[${a}] ${v}`); });
    });
    return [...out];
  }

  return { apply, tr, missing, get lang() { return lang; } };
})();

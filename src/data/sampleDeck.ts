import type { StudyDeck } from '../types';

export const SAMPLE_DECK_ID = 'deck-sample-lich-su-11';

export const SAMPLE_STUDY_DECK: StudyDeck = {
  id: SAMPLE_DECK_ID,
  title: 'Bộ đề minh họa giao diện (Lịch sử 11)',
  subject: 'Lịch sử 11',
  institution: 'Dữ liệu minh họa tạm thời — Admin hãy đăng nhập và tải file đề cương PDF/DOCX gốc lên để lưu nguyên văn vào Database',
  scope: 'Bài 1: Cách mạng tư sản | Bài 2: Sự phát triển của CNTB | Bài 3: Liên bang Xô viết | Bài 4: Sự phát triển của CNXH',
  createdAt: '2026-12-10T00:00:00.000Z',
  updatedAt: '2026-12-10T00:00:00.000Z',
  mcq: [
    {
      id: 'sample-mcq-1',
      number: 1,
      topic: 'Bài 1: Cách mạng tư sản',
      prompt: 'Nhiệm vụ cơ bản về mặt dân chủ của các cuộc cách mạng tư sản từ giữa thế kỉ XVI đến đầu thế kỉ XX là gì?',
      options: [
        { key: 'A', text: 'Xóa bỏ chế độ phong kiến chuyên chế, xác lập nền dân chủ tư sản.' },
        { key: 'B', text: 'Đưa giai cấp công nhân lên nắm quyền lãnh đạo nhà nước.' },
        { key: 'C', text: 'Xóa bỏ hoàn toàn sự phân hóa giàu nghèo trong xã hội.' },
        { key: 'D', text: 'Thiết lập ách cai trị của chủ nghĩa thực dân tại châu Âu.' },
      ],
      correctKey: 'A',
      explanation: 'Nhiệm vụ dân chủ của cách mạng tư sản là xóa bỏ chế độ phong kiến chuyên chế, xác lập nền dân chủ tư sản và quyền tự do kinh doanh.',
    },
    {
      id: 'sample-mcq-2',
      number: 2,
      topic: 'Bài 1: Cách mạng tư sản',
      prompt: 'Mục tiêu chung của các cuộc cách mạng tư sản thời cận đại là gì?',
      options: [
        { key: 'A', text: 'Mở đường cho chủ nghĩa tư bản phát triển.' },
        { key: 'B', text: 'Xây dựng nhà nước xã hội chủ nghĩa trên toàn cầu.' },
        { key: 'C', text: 'Duy trì đặc quyền ruộng đất của quý tộc phong kiến.' },
        { key: 'D', text: 'Xóa bỏ hoàn toàn mọi mâu thuẫn giai cấp.' },
      ],
      correctKey: 'A',
      explanation: 'Các cuộc cách mạng tư sản đều nhằm lật đổ rào cản phong kiến hoặc thực dân để mở đường cho kinh tế tư bản chủ nghĩa phát triển.',
    },
    {
      id: 'sample-mcq-3',
      number: 3,
      topic: 'Bài 1: Cách mạng tư sản',
      prompt: 'Lực lượng nào giữ vai trò động lực quyết định thắng lợi của các cuộc cách mạng tư sản?',
      options: [
        { key: 'A', text: 'Tầng lớp địa chủ bảo thủ.' },
        { key: 'B', text: 'Vua và triều đình phong kiến.' },
        { key: 'C', text: 'Quần chúng nhân dân lao động.' },
        { key: 'D', text: 'Các công ty độc quyền xuyên quốc gia.' },
      ],
      correctKey: 'C',
      explanation: 'Giai cấp tư sản hoặc quý tộc mới giữ vai trò lãnh đạo, còn quần chúng nhân dân là lực lượng đông đảo quyết định thắng lợi của cách mạng.',
    },
    {
      id: 'sample-mcq-4',
      number: 4,
      topic: 'Bài 1: Cách mạng tư sản',
      prompt: 'Giai cấp nào KHÔNG phải là lực lượng lãnh đạo của các cuộc cách mạng tư sản từ thế kỉ XVI đến đầu thế kỉ XX?',
      options: [
        { key: 'A', text: 'Giai cấp tư sản.' },
        { key: 'B', text: 'Tầng lớp quý tộc mới.' },
        { key: 'C', text: 'Tầng lớp chủ nô tư sản hóa.' },
        { key: 'D', text: 'Giai cấp công nhân.' },
      ],
      correctKey: 'D',
      explanation: 'Giai cấp công nhân tham gia với tư cách quần chúng nhân dân, không phải lực lượng lãnh đạo cách mạng tư sản.',
    },
    {
      id: 'sample-mcq-5',
      number: 5,
      topic: 'Bài 2: Sự phát triển của CNTB',
      prompt: 'Vì sao vào cuối thế kỉ XIX đầu thế kỉ XX, nước Anh được gọi là "đế quốc mà Mặt Trời không bao giờ lặn"?',
      options: [
        { key: 'A', text: 'Nước Anh có diện tích chính quốc lớn nhất châu Âu.' },
        { key: 'B', text: 'Nước Anh sở hữu hệ thống thuộc địa rộng lớn trải khắp các châu lục.' },
        { key: 'C', text: 'Nước Anh nằm gần đường xích đạo nên có nắng quanh năm.' },
        { key: 'D', text: 'Nước Anh là quốc gia duy nhất tiến hành công nghiệp hóa.' },
      ],
      correctKey: 'B',
      explanation: 'Hệ thống thuộc địa của đế quốc Anh rộng khoảng 33 triệu km2, phân bố khắp các múi giờ trên thế giới.',
    },
    {
      id: 'sample-mcq-6',
      number: 6,
      topic: 'Bài 2: Sự phát triển của CNTB',
      prompt: 'Nhờ đâu mà từ nửa sau thế kỉ XIX, Nhật Bản tránh được nguy cơ trở thành thuộc địa của thực dân phương Tây?',
      options: [
        { key: 'A', text: 'Kí kết liên minh quân sự với toàn bộ các nước châu Âu.' },
        { key: 'B', text: 'Thực hiện cuộc Duy tân Minh Trị cải cách toàn diện đất nước.' },
        { key: 'C', text: 'Đóng cửa tuyệt đối không giao thương với bên ngoài.' },
        { key: 'D', text: 'Được các nước phương Tây viện trợ kinh tế miễn phí.' },
      ],
      correctKey: 'B',
      explanation: 'Cuộc Duy tân Minh Trị (1868) giúp Nhật Bản canh tân kinh tế, chính trị, giáo dục, quân sự và chuyển sang chủ nghĩa tư bản.',
    },
    {
      id: 'sample-mcq-7',
      number: 7,
      topic: 'Bài 2: Sự phát triển của CNTB',
      prompt: 'Khái niệm "chủ nghĩa tư bản hiện đại" dùng để chỉ giai đoạn phát triển của chủ nghĩa tư bản từ thời điểm nào?',
      options: [
        { key: 'A', text: 'Ngay sau cuộc Cách mạng công nghiệp lần thứ nhất.' },
        { key: 'B', text: 'Sau khi Chiến tranh thế giới thứ nhất kết thúc.' },
        { key: 'C', text: 'Sau khi Chiến tranh thế giới thứ hai kết thúc.' },
        { key: 'D', text: 'Từ khi các nước phương Tây phát kiến ra châu Mĩ.' },
      ],
      correctKey: 'C',
      explanation: 'Chủ nghĩa tư bản hiện đại là thuật ngữ chỉ chủ nghĩa tư bản phát triển từ sau Chiến tranh thế giới thứ hai (1945) đến nay.',
    },
    {
      id: 'sample-mcq-8',
      number: 8,
      topic: 'Bài 2: Sự phát triển của CNTB',
      prompt: 'Đặc trưng nổi bật của chủ nghĩa tư bản hiện đại là sự kết hợp giữa sức mạnh của các tổ chức độc quyền tư nhân với yếu tố nào?',
      options: [
        { key: 'A', text: 'Quyền lực của các lãnh chúa phong kiến.' },
        { key: 'B', text: 'Sức mạnh điều tiết của nhà nước (độc quyền nhà nước).' },
        { key: 'C', text: 'Kinh tế tự cấp tự túc ở nông thôn.' },
        { key: 'D', text: 'Sự xóa bỏ hoàn toàn kinh tế thị trường.' },
      ],
      correctKey: 'B',
      explanation: 'Chủ nghĩa tư bản hiện đại nổi bật với độc quyền nhà nước, ứng dụng thành tựu khoa học công nghệ mới và khả năng tự điều chỉnh.',
    },
    {
      id: 'sample-mcq-9',
      number: 9,
      topic: 'Bài 3: Liên bang Xô viết',
      prompt: 'Sự kiện nào đánh dấu hoàn thành quá trình thành lập Nhà nước Liên bang Cộng hòa xã hội chủ nghĩa Xô viết?',
      options: [
        { key: 'A', text: 'Cách mạng tháng Mười Nga bùng nổ năm 1917.' },
        { key: 'B', text: 'Thực hiện Chính sách kinh tế mới (NEP) năm 1921.' },
        { key: 'C', text: 'Bản Hiến pháp đầu tiên của Liên Xô được thông qua năm 1924.' },
        { key: 'D', text: 'Hồng quân Liên Xô đánh bại phát xít Đức năm 1945.' },
      ],
      correctKey: 'C',
      explanation: 'Liên Xô được thành lập tháng 12/1922, và việc thông qua Hiến pháp đầu tiên năm 1924 đã hoàn thành quá trình thành lập nhà nước liên bang.',
    },
    {
      id: 'sample-mcq-10',
      number: 10,
      topic: 'Bài 3: Liên bang Xô viết',
      prompt: 'Tư tưởng chỉ đạo của V.I. Lê-nin trong việc thành lập Liên bang Xô viết KHÔNG bao gồm nội dung nào sau đây?',
      options: [
        { key: 'A', text: 'Bình đẳng về mọi mặt giữa các dân tộc.' },
        { key: 'B', text: 'Quyền dân tộc tự quyết.' },
        { key: 'C', text: 'Xây dựng cộng đồng anh em đoàn kết giữa các dân tộc.' },
        { key: 'D', text: 'Xây dựng nền chuyên chính dân chủ tư sản.' },
      ],
      correctKey: 'D',
      explanation: 'Liên bang Xô viết được xây dựng trên nền tảng chuyên chính vô sản và nguyên tắc bình đẳng, tự quyết của các dân tộc.',
    },
    {
      id: 'sample-mcq-11',
      number: 11,
      topic: 'Bài 4: Sự phát triển của CNXH',
      prompt: 'Nguyên nhân sâu xa, cơ bản nhất dẫn đến sự khủng hoảng và sụp đổ của chế độ xã hội chủ nghĩa ở Liên Xô và Đông Âu là gì?',
      options: [
        { key: 'A', text: 'Không có nguồn tài nguyên thiên nhiên để phát triển công nghiệp.' },
        { key: 'B', text: 'Xây dựng mô hình chủ nghĩa xã hội còn nhiều khuyết tật, thiếu phù hợp với thực tiễn.' },
        { key: 'C', text: 'Thiếu đội ngũ cán bộ khoa học kĩ thuật trình độ cao.' },
        { key: 'D', text: 'Chưa từng đạt được thành tựu kinh tế nào sau năm 1945.' },
      ],
      correctKey: 'B',
      explanation: 'Mô hình kế hoạch hóa tập trung quan liêu bao cấp kéo dài, chậm đổi mới phù hợp với bối cảnh mới là nguyên nhân gốc rễ.',
    },
    {
      id: 'sample-mcq-12',
      number: 12,
      topic: 'Bài 4: Sự phát triển của CNXH',
      prompt: 'Điểm tương đồng cơ bản giữa công cuộc cải cách mở cửa ở Trung Quốc (1978) và công cuộc Đổi mới ở Việt Nam (1986) là gì?',
      options: [
        { key: 'A', text: 'Đặt cải tổ đa nguyên chính trị lên hàng đầu.' },
        { key: 'B', text: 'Lấy phát triển kinh tế làm trọng tâm, giữ vững định hướng xã hội chủ nghĩa.' },
        { key: 'C', text: 'Duy trì hoàn toàn cơ chế bao cấp, khép kín với thị trường thế giới.' },
        { key: 'D', text: 'Chỉ cải cách giáo dục và văn hóa, không thay đổi kinh tế.' },
      ],
      correctKey: 'B',
      explanation: 'Cả Việt Nam và Trung Quốc đều lấy đổi mới kinh tế làm trọng tâm, kết hợp cơ chế thị trường với giữ vững ổn định chính trị.',
    },
  ],
  trueFalse: [
    {
      id: 'sample-tf-1',
      number: 1,
      topic: 'Bài 3: Liên bang Xô viết',
      prompt: 'Đọc đoạn tóm tắt tư liệu lịch sử sau đây và chọn Đúng hoặc Sai cho mỗi nhận định:',
      passage:
        'Tháng 12 năm 1922, trên cơ sở tư tưởng bình đẳng và quyền tự quyết của các dân tộc do V.I. Lê-nin đề xướng, Đại hội lần thứ nhất các Xô viết toàn Liên bang đã quyết định thành lập Liên bang Cộng hòa xã hội chủ nghĩa Xô viết. Sự kiện này chấm dứt tình trạng bất bình đẳng dân tộc trước đây, củng cố sức mạnh chung để xây dựng đất nước và bảo vệ thành quả Cách mạng tháng Mười.',
      source: 'Tổng hợp kiến thức trọng tâm Bài 3 - Lịch sử 11',
      statements: [
        {
          key: 'a',
          text: 'Việc thành lập Liên bang Xô viết góp phần củng cố sức mạnh đoàn kết của các dân tộc Xô viết.',
          isTrue: true,
          explanation: 'Đúng. Đoạn tư liệu khẳng định sự kiện này củng cố sức mạnh chung để xây dựng và bảo vệ đất nước.',
        },
        {
          key: 'b',
          text: 'Nguyên tắc chỉ đạo khi thành lập Liên bang Xô viết là bình đẳng và quyền dân tộc tự quyết.',
          isTrue: true,
          explanation: 'Đúng. Đây là tư tưởng cốt lõi của V.I. Lê-nin khi tổ chức nhà nước liên bang.',
        },
        {
          key: 'c',
          text: 'Liên bang Xô viết được thành lập ngay trong năm diễn ra Cách mạng tháng Mười (1917).',
          isTrue: false,
          explanation: 'Sai. Liên bang Xô viết được thành lập vào tháng 12/1922, không phải năm 1917.',
        },
        {
          key: 'd',
          text: 'Sự ra đời của Liên bang Xô viết đánh dấu chủ nghĩa xã hội đã trở thành hệ thống thế giới.',
          isTrue: false,
          explanation: 'Sai. Chủ nghĩa xã hội chỉ trở thành hệ thống thế giới sau Chiến tranh thế giới thứ hai (khi các nước Đông Âu và châu Á đi theo con đường XHCN).',
        },
      ],
    },
    {
      id: 'sample-tf-2',
      number: 2,
      topic: 'Bài 4: Khủng hoảng và bài học lịch sử',
      prompt: 'Đọc đoạn tóm tắt tư liệu lịch sử sau đây và chọn Đúng hoặc Sai cho mỗi nhận định:',
      passage:
        'Giai đoạn 1989 đến 1991, chế độ xã hội chủ nghĩa ở các nước Đông Âu và Liên Xô lần lượt sụp đổ. Đây là tổn thất lớn đối với phong trào cách mạng thế giới, khiến chủ nghĩa xã hội không còn tồn tại với tư cách một hệ thống thế giới như trước. Tuy nhiên, đây chỉ là sự sụp đổ của một mô hình chủ nghĩa xã hội chưa phù hợp; nhiều quốc gia khác như Việt Nam, Trung Quốc, Lào, Cu-ba vẫn tiếp tục đổi mới, cải cách và đạt được nhiều thành tựu nổi bật.',
      source: 'Tổng hợp kiến thức trọng tâm Bài 4 - Lịch sử 11',
      statements: [
        {
          key: 'a',
          text: 'Sau năm 1991, chủ nghĩa xã hội không còn tồn tại dưới dạng một hệ thống thế giới.',
          isTrue: true,
          explanation: 'Đúng. Hệ thống XHCN ở Liên Xô và Đông Âu tan rã làm chấm dứt hệ thống XHCN thế giới.',
        },
        {
          key: 'b',
          text: 'Sự sụp đổ ở Liên Xô và Đông Âu đồng nghĩa mọi nước xã hội chủ nghĩa trên thế giới đều tan rã.',
          isTrue: false,
          explanation: 'Sai. Việt Nam, Trung Quốc, Lào, Cu-ba vẫn kiên định con đường đi lên chủ nghĩa xã hội và tiến hành đổi mới.',
        },
        {
          key: 'c',
          text: 'Bản chất của sự sụp đổ giai đoạn 1989 - 1991 là sự sụp đổ của một mô hình xây dựng chủ nghĩa xã hội có nhiều hạn chế.',
          isTrue: true,
          explanation: 'Đúng. Đây là sự sụp đổ của mô hình tập trung quan liêu bao cấp thiếu linh hoạt, không phải sự cáo chung của lí tưởng XHCN.',
        },
        {
          key: 'd',
          text: 'Từ bài học của Liên Xô và Đông Âu, Việt Nam chủ trương giữ nguyên cơ chế tập trung bao cấp để bảo vệ ổn định.',
          isTrue: false,
          explanation: 'Sai. Việt Nam xóa bỏ cơ chế tập trung quan liêu bao cấp và chuyển sang nền kinh tế thị trường định hướng XHCN từ năm 1986.',
        },
      ],
    },
    {
      id: 'sample-tf-3',
      number: 3,
      topic: 'Bài 4: Cải cách mở cửa ở Trung Quốc',
      prompt: 'Đọc đoạn tóm tắt tư liệu lịch sử sau đây và chọn Đúng hoặc Sai cho mỗi nhận định:',
      passage:
        'Từ tháng 12/1978, Trung Quốc tiến hành đường lối cải cách, mở cửa với trọng tâm là phát triển kinh tế. Trung Quốc xây dựng nền kinh tế thị trường xã hội chủ nghĩa với nhiều thành phần kinh tế cùng tồn tại, trong đó khu vực công hữu giữ vai trò chủ thể, đồng thời kiên trì bốn nguyên tắc cơ bản về ổn định chính trị và vai trò lãnh đạo của Đảng Cộng sản Trung Quốc.',
      source: 'Tổng hợp kiến thức trọng tâm Bài 4 - Lịch sử 11',
      statements: [
        {
          key: 'a',
          text: 'Đường lối cải cách, mở cửa của Trung Quốc bắt đầu được triển khai từ cuối năm 1978.',
          isTrue: true,
          explanation: 'Đúng. Hội nghị Trung ương 3 khóa XI tháng 12/1978 đã mở đầu công cuộc cải cách, mở cửa.',
        },
        {
          key: 'b',
          text: 'Trong nền kinh tế cải cách của Trung Quốc, thành phần kinh tế nhà nước độc quyền tuyệt đối và loại bỏ các thành phần khác.',
          isTrue: false,
          explanation: 'Sai. Trung Quốc phát triển kinh tế nhiều thành phần cùng tồn tại, trong đó kinh tế công hữu giữ vai trò chủ thể.',
        },
        {
          key: 'c',
          text: 'Việc kiên trì bốn nguyên tắc cơ bản nhằm bảo đảm ổn định chính trị và định hướng xã hội chủ nghĩa.',
          isTrue: true,
          explanation: 'Đúng. Đây là nguyên tắc xuyên suốt giúp Trung Quốc cải cách kinh tế mà vẫn giữ vững ổn định chính trị.',
        },
        {
          key: 'd',
          text: 'Thực tiễn cải cách ở Trung Quốc cho thấy sự linh hoạt khi kết hợp định hướng xã hội chủ nghĩa với quy luật kinh tế thị trường.',
          isTrue: true,
          explanation: 'Đúng. Đây là sáng tạo nổi bật giúp kinh tế Trung Quốc tăng trưởng mạnh mẽ nhiều thập kỉ liên tiếp.',
        },
      ],
    },
  ],
  shortAnswer: [
    {
      id: 'sample-sa-1',
      number: 1,
      topic: 'Bài 3: Liên bang Xô viết',
      prompt: 'Liên bang Cộng hòa xã hội chủ nghĩa Xô viết chính thức được thành lập vào năm nào?',
      acceptedAnswers: ['1922', 'năm 1922', '12/1922', 'tháng 12 năm 1922', '30/12/1922'],
      hint: 'Sau Cách mạng tháng Mười 5 năm.',
      explanation: 'Ngày 30/12/1922, Đại hội Xô viết toàn Liên bang tuyên bố thành lập Liên bang CHXHCN Xô viết.',
    },
    {
      id: 'sample-sa-2',
      number: 2,
      topic: 'Bài 4: Hệ thống XHCN',
      prompt: 'Cách mạng Cu-ba giành thắng lợi vào năm nào, mở đầu cho chủ nghĩa xã hội ở khu vực Mĩ Latinh?',
      acceptedAnswers: ['1959', 'năm 1959', '1/1/1959'],
      hint: 'Cuối thập niên 50 của thế kỉ XX.',
      explanation: 'Ngày 1/1/1959, Cách mạng Cu-ba thắng lợi, nước Cộng hòa Cu-ba ra đời và từ 1961 bước vào xây dựng CNXH.',
    },
    {
      id: 'sample-sa-3',
      number: 3,
      topic: 'Bài 4: Cải cách - Đổi mới',
      prompt: 'Công cuộc cải cách, mở cửa ở Trung Quốc được khởi xướng vào năm nào?',
      acceptedAnswers: ['1978', 'năm 1978', '12/1978', 'tháng 12 năm 1978'],
      hint: 'Trước công cuộc Đổi mới của Việt Nam 8 năm.',
      explanation: 'Tháng 12/1978, Trung Quốc đề ra đường lối cải cách, mở cửa.',
    },
    {
      id: 'sample-sa-4',
      number: 4,
      topic: 'Bài 4: Cải cách - Đổi mới',
      prompt: 'Đại hội VI của Đảng Cộng sản Việt Nam khởi xướng đường lối Đổi mới đất nước vào năm nào?',
      acceptedAnswers: ['1986', 'năm 1986', '12/1986', 'tháng 12 năm 1986'],
      hint: 'Thập niên 80 của thế kỉ XX.',
      explanation: 'Tháng 12/1986, Đại hội đại biểu toàn quốc lần thứ VI đề ra đường lối Đổi mới toàn diện ở Việt Nam.',
    },
    {
      id: 'sample-sa-5',
      number: 5,
      topic: 'Bài 4: Khủng hoảng XHCN',
      prompt: 'Chế độ xã hội chủ nghĩa ở Liên Xô chính thức chấm dứt tồn tại vào năm nào?',
      acceptedAnswers: ['1991', 'năm 1991', '12/1991', '25/12/1991'],
      hint: 'Đầu thập niên 90 của thế kỉ XX.',
      explanation: 'Tháng 12/1991, Liên Xô tan rã sau hơn 70 năm tồn tại.',
    },
    {
      id: 'sample-sa-6',
      number: 6,
      topic: 'Bài 2: Sự phát triển của CNTB',
      prompt: 'Thế kỉ XIX, cuộc cải cách nào ở Nhật Bản đã mở đường cho nước này phát triển theo con đường tư bản chủ nghĩa?',
      acceptedAnswers: ['Duy tân Minh Trị', 'Cải cách Minh Trị', 'cuộc Duy tân Minh Trị', 'Minh Trị duy tân'],
      hint: 'Gắn với tên hiệu của Thiên hoàng năm 1868.',
      explanation: 'Cuộc Duy tân Minh Trị (1868) giúp Nhật Bản hiện đại hóa và giữ vững độc lập dân tộc.',
    },
  ],
  essay: [
    {
      id: 'sample-essay-1',
      number: 1,
      topic: 'Bài 4: Hệ thống XHCN sau 1945',
      prompt:
        'Khái quát quá trình hình thành, mở rộng hệ thống xã hội chủ nghĩa sau Chiến tranh thế giới thứ hai. Phân tích vai trò, vị trí của hệ thống xã hội chủ nghĩa đối với thế giới. (3 điểm)',
      maxPoints: 3,
      modelAnswer: `a) Khái quát quá trình hình thành và mở rộng:
- Sau thắng lợi của các cuộc cách mạng dân chủ nhân dân ở Đông Âu (1945 - 1949), chủ nghĩa xã hội vượt khỏi phạm vi một nước và trở thành hệ thống thế giới.
- Thắng lợi của cách mạng Việt Nam (1945), Triều Tiên (1948), Trung Quốc (1949) và Lào (1975) mở rộng không gian địa lí của chủ nghĩa xã hội từ châu Âu sang châu Á.
- Thắng lợi của cách mạng Cu-ba (1959) và việc Cu-ba xây dựng chủ nghĩa xã hội từ năm 1961 đánh dấu sự mở rộng sang khu vực Mĩ Latinh.
- Một số nước ở châu Á, châu Phi, Mĩ Latinh sau khi giành độc lập cũng tuyên bố định hướng phát triển xã hội chủ nghĩa.

b) Vai trò, vị trí đối với thế giới:
- Trở thành một lực lượng chính trị, quân sự, kinh tế hùng hậu, đạt nhiều thành tựu khoa học kĩ thuật lớn, nhất là chinh phục vũ trụ.
- Liên Xô là một trong hai siêu cường trong Trật tự hai cực I-an-ta, tạo thế cân bằng chiến lược và quân sự với Mĩ.
- Có ảnh hưởng quan trọng trong việc giải quyết các vấn đề quốc tế như phi thực dân hóa, bảo vệ hòa bình, giải trừ quân bị.
- Là chỗ dựa vững chắc cho phong trào cách mạng thế giới, phong trào giải phóng dân tộc và đấu tranh vì hòa bình, tiến bộ xã hội.`,
      ideaPoints: [
        {
          id: 'es1-p1',
          section: 'a) Quá trình hình thành, mở rộng',
          text: 'Thắng lợi của các cuộc cách mạng dân chủ nhân dân ở Đông Âu (1945 - 1949) đưa chủ nghĩa xã hội vượt khỏi phạm vi một nước trở thành hệ thống thế giới.',
          keywords: ['Đông Âu', '1945', '1949', 'vượt khỏi phạm vi một nước|hệ thống thế giới'],
          weight: 1,
        },
        {
          id: 'es1-p2',
          section: 'a) Quá trình hình thành, mở rộng',
          text: 'Mở rộng sang châu Á qua thắng lợi của cách mạng Việt Nam (1945), Triều Tiên (1948), Trung Quốc (1949) và Lào (1975).',
          keywords: ['châu Á', 'Việt Nam', 'Trung Quốc', 'Triều Tiên|Lào', '1949'],
          weight: 1,
        },
        {
          id: 'es1-p3',
          section: 'a) Quá trình hình thành, mở rộng',
          text: 'Cách mạng Cu-ba thành công (1959) và đi lên chủ nghĩa xã hội (1961) đánh dấu mở rộng sang khu vực Mĩ Latinh.',
          keywords: ['Cu-ba|Cuba', '1959', '1961', 'Mĩ Latinh|Mỹ Latinh'],
          weight: 1,
        },
        {
          id: 'es1-p4',
          section: 'a) Quá trình hình thành, mở rộng',
          text: 'Một số quốc gia châu Á, châu Phi, Mĩ Latinh sau khi giành độc lập lựa chọn định hướng xã hội chủ nghĩa.',
          keywords: ['châu Phi', 'độc lập', 'định hướng'],
          weight: 0.75,
        },
        {
          id: 'es1-p5',
          section: 'b) Vai trò, vị trí đối với thế giới',
          text: 'Trở thành lực lượng chính trị, quân sự, kinh tế hùng hậu, đạt đỉnh cao khoa học kĩ thuật, đặc biệt là chinh phục vũ trụ.',
          keywords: ['chính trị', 'quân sự', 'kinh tế', 'khoa học kĩ thuật|chinh phục vũ trụ'],
          weight: 1,
        },
        {
          id: 'es1-p6',
          section: 'b) Vai trò, vị trí đối với thế giới',
          text: 'Liên Xô là một siêu cường trong Trật tự hai cực I-an-ta, tạo thế cân bằng chiến lược và quân sự với Mĩ.',
          keywords: ['siêu cường', 'hai cực|I-an-ta', 'cân bằng', 'Mĩ|Mỹ'],
          weight: 1,
        },
        {
          id: 'es1-p7',
          section: 'b) Vai trò, vị trí đối với thế giới',
          text: 'Đóng vai trò quan trọng trong giải quyết các vấn đề quốc tế như phi thực dân hóa, bảo vệ hòa bình, giải trừ quân bị.',
          keywords: ['vấn đề quốc tế', 'phi thực dân hóa|hòa bình|giải trừ quân bị'],
          weight: 1,
        },
        {
          id: 'es1-p8',
          section: 'b) Vai trò, vị trí đối với thế giới',
          text: 'Là chỗ dựa vững chắc cho phong trào cách mạng thế giới, phong trào giải phóng dân tộc và tiến bộ xã hội.',
          keywords: ['chỗ dựa', 'giải phóng dân tộc', 'cách mạng thế giới|tiến bộ xã hội'],
          weight: 1,
        },
      ],
    },
    {
      id: 'sample-essay-2',
      number: 2,
      topic: 'Bài 4: Việt Nam và hệ thống XHCN',
      prompt:
        'Việt Nam có vai trò như thế nào đối với sự phát triển của hệ thống xã hội chủ nghĩa? Nêu những hành động cụ thể của học sinh để đóng góp vào công cuộc xây dựng chủ nghĩa xã hội ở Việt Nam. (2 điểm)',
      maxPoints: 2,
      modelAnswer: `a) Vai trò của Việt Nam:
- Góp phần mở rộng không gian địa lí và tăng cường sức mạnh của chủ nghĩa xã hội ở khu vực Đông Nam Á và trên thế giới.
- Thành công của công cuộc Đổi mới từ năm 1986 đến nay khẳng định sức sống của chủ nghĩa xã hội và chứng minh con đường đi lên chủ nghĩa xã hội ở Việt Nam phù hợp với thực tiễn đất nước và xu thế thời đại.

b) Hành động cụ thể của học sinh:
- Học tập và rèn luyện: trau dồi đạo đức, tri thức, ngoại ngữ, công nghệ thông tin để trở thành nguồn nhân lực chất lượng cao.
- Lao động và sáng tạo: rèn tác phong kỉ luật, trách nhiệm, tích cực nghiên cứu khoa học, thực hành tiết kiệm và bảo vệ môi trường.
- Cộng đồng và pháp luật: tham gia hoạt động tình nguyện, gìn giữ bản sắc văn hóa dân tộc và chấp hành nghiêm chỉnh pháp luật.
- Ý thức công dân và quốc phòng: tin tưởng vào đường lối của Đảng, học tốt giáo dục quốc phòng - an ninh, sẵn sàng bảo vệ Tổ quốc và đấu tranh chống tiêu cực.`,
      ideaPoints: [
        {
          id: 'es2-p1',
          section: 'a) Vai trò của Việt Nam',
          text: 'Mở rộng không gian địa lí và tăng cường sức mạnh của chủ nghĩa xã hội ở Đông Nam Á và thế giới.',
          keywords: ['mở rộng', 'không gian|sức mạnh', 'Đông Nam Á'],
          weight: 1,
        },
        {
          id: 'es2-p2',
          section: 'a) Vai trò của Việt Nam',
          text: 'Thành công của công cuộc Đổi mới từ 1986 chứng minh sức sống của chủ nghĩa xã hội và sự phù hợp với thực tiễn đất nước, xu thế thời đại.',
          keywords: ['Đổi mới', '1986', 'sức sống', 'phù hợp|thời đại'],
          weight: 1,
        },
        {
          id: 'es2-p3',
          section: 'b) Hành động cụ thể của học sinh',
          text: 'Học tập, rèn luyện đạo đức, tri thức, ngoại ngữ và công nghệ thông tin để trở thành nguồn nhân lực chất lượng cao.',
          keywords: ['học tập|tri thức', 'đạo đức', 'ngoại ngữ|công nghệ', 'nhân lực'],
          weight: 1,
        },
        {
          id: 'es2-p4',
          section: 'b) Hành động cụ thể của học sinh',
          text: 'Lao động kỉ luật, trách nhiệm, sáng tạo nghiên cứu khoa học, tiết kiệm và bảo vệ môi trường.',
          keywords: ['lao động|kỉ luật|sáng tạo', 'nghiên cứu khoa học|tiết kiệm', 'bảo vệ môi trường'],
          weight: 1,
        },
        {
          id: 'es2-p5',
          section: 'b) Hành động cụ thể của học sinh',
          text: 'Tham gia tình nguyện cộng đồng, gìn giữ bản sắc văn hóa dân tộc và chấp hành nghiêm pháp luật.',
          keywords: ['tình nguyện|cộng đồng', 'bản sắc văn hóa', 'pháp luật'],
          weight: 1,
        },
        {
          id: 'es2-p6',
          section: 'b) Hành động cụ thể của học sinh',
          text: 'Nâng cao ý thức công dân, học tốt quốc phòng an ninh, sẵn sàng bảo vệ Tổ quốc và đấu tranh chống tiêu cực.',
          keywords: ['quốc phòng|an ninh', 'bảo vệ Tổ quốc', 'chống tiêu cực|ý thức công dân'],
          weight: 1,
        },
      ],
    },
  ],
  flashcards: [
    {
      id: 'fc-1',
      front: 'Hai nhiệm vụ cơ bản của các cuộc cách mạng tư sản thời cận đại là gì?',
      back: '1. Nhiệm vụ dân tộc: xóa bỏ cát cứ phong kiến hoặc ách thống trị ngoại bang, thống nhất thị trường.\n2. Nhiệm vụ dân chủ: xóa bỏ phong kiến chuyên chế, xác lập nền dân chủ tư sản.',
      tag: 'Bài 1',
    },
    {
      id: 'fc-2',
      front: 'Phân biệt lực lượng lãnh đạo và động lực của cách mạng tư sản?',
      back: '• Lãnh đạo: giai cấp tư sản, quý tộc mới hoặc chủ nô tư sản hóa.\n• Động lực quyết định thắng lợi: quần chúng nhân dân (nông dân, công nhân, thị dân).',
      tag: 'Bài 1',
    },
    {
      id: 'fc-3',
      front: 'Đặc trưng nổi bật của chủ nghĩa tư bản hiện đại (từ sau 1945)?',
      back: '• Độc quyền nhà nước.\n• Sức sản xuất phát triển cao dựa trên khoa học công nghệ.\n• Lực lượng lao động chuyển biến mạnh về cơ cấu.\n• Liên tục tự điều chỉnh và thích ứng; là hệ thống mang tính toàn cầu.',
      tag: 'Bài 2',
    },
    {
      id: 'fc-4',
      front: 'Những thách thức lớn đối với chủ nghĩa tư bản hiện đại ngày nay?',
      back: '• Khủng hoảng kinh tế, tài chính có tính chu kì và toàn cầu.\n• Biến đổi khí hậu, cạn kiệt tài nguyên.\n• Bất bình đẳng xã hội, phân hóa giàu nghèo, mâu thuẫn chính trị.',
      tag: 'Bài 2',
    },
    {
      id: 'fc-5',
      front: 'Mốc thời gian thành lập và hoàn thành thành lập Liên bang Xô viết?',
      back: '• 30/12/1922: Thành lập Liên bang CHXHCN Xô viết (ban đầu gồm 4 nước: Nga, Bê-la-rút, U-crai-na, Ngoại Cáp-ca-dơ).\n• 1924: Thông qua bản Hiến pháp đầu tiên, hoàn thành quá trình thành lập.',
      tag: 'Bài 3',
    },
    {
      id: 'fc-6',
      front: 'Tư tưởng chỉ đạo của V.I. Lê-nin khi thành lập Liên bang Xô viết?',
      back: '• Bình đẳng về mọi mặt giữa các dân tộc.\n• Quyền dân tộc tự quyết.\n• Xây dựng cộng đồng anh em đoàn kết giữa các dân tộc.',
      tag: 'Bài 3',
    },
    {
      id: 'fc-7',
      front: 'Các mốc mở rộng hệ thống XHCN sau Chiến tranh thế giới thứ hai?',
      back: '• Đông Âu (1945 - 1949): trở thành hệ thống thế giới.\n• Châu Á: Việt Nam (1945), Triều Tiên (1948), Trung Quốc (1949), Lào (1975).\n• Mĩ Latinh: Cu-ba (1959 thắng lợi, 1961 xây dựng CNXH).',
      tag: 'Bài 4',
    },
    {
      id: 'fc-8',
      front: 'So sánh năm khởi xướng và trọng tâm của Trung Quốc và Việt Nam?',
      back: '• Trung Quốc: Cải cách, mở cửa từ 12/1978.\n• Việt Nam: Đổi mới toàn diện từ 12/1986.\n• Điểm chung: Lấy phát triển kinh tế làm trọng tâm, kết hợp cơ chế thị trường với giữ vững định hướng XHCN.',
      tag: 'Bài 4',
    },
  ],
  summaryNotes: `# Tóm tắt trọng tâm Lịch sử 11 (Học kì I)

## Bài 1: Một số vấn đề chung về cách mạng tư sản
- Mục tiêu: lật đổ chế độ phong kiến / thực dân, mở đường cho chủ nghĩa tư bản phát triển.
- Nhiệm vụ: gồm nhiệm vụ dân tộc (thống nhất đất nước, giải phóng dân tộc) và nhiệm vụ dân chủ (xóa bỏ chuyên chế, lập nền dân chủ tư sản).
- Lực lượng: lãnh đạo là giai cấp tư sản / quý tộc mới; động lực quyết định là quần chúng nhân dân.

## Bài 2: Sự xác lập và phát triển của chủ nghĩa tư bản
- Cuối thế kỉ XIX - đầu thế kỉ XX: chủ nghĩa tư bản chuyển sang giai đoạn độc quyền (chủ nghĩa đế quốc), đẩy mạnh xâm lược thuộc địa.
- Nhật Bản nhờ Duy tân Minh Trị (1868) đã giữ được độc lập và phát triển tư bản chủ nghĩa.
- Từ sau 1945: chủ nghĩa tư bản hiện đại với độc quyền nhà nước, ứng dụng khoa học công nghệ cao, nhưng đối mặt khủng hoảng toàn cầu và biến đổi khí hậu.

## Bài 3: Sự hình thành Liên bang Cộng hòa xã hội chủ nghĩa Xô viết
- 30/12/1922: Thành lập Liên bang Xô viết trên nguyên tắc bình đẳng, dân tộc tự quyết của V.I. Lê-nin.
- 1924: Hiến pháp đầu tiên được thông qua, hoàn thành quá trình thành lập nhà nước liên bang.
- Ý nghĩa: củng cố sức mạnh đoàn kết các dân tộc Xô viết, xác lập mô hình nhà nước kiểu mới, nâng cao vị thế Liên Xô trên trường quốc tế.

## Bài 4: Sự phát triển của chủ nghĩa xã hội từ sau Chiến tranh thế giới thứ hai đến nay
- Mở rộng sang Đông Âu (1945-1949), châu Á (Việt Nam, Triều Tiên, Trung Quốc, Lào) và Mĩ Latinh (Cu-ba).
- 1989 - 1991: Sụp đổ mô hình XHCN ở Đông Âu và Liên Xô do mô hình tập trung quan liêu bao cấp kéo dài, chậm đổi mới phù hợp thực tiễn.
- Cải cách ở Trung Quốc (từ 1978) và Đổi mới ở Việt Nam (từ 1986) lấy phát triển kinh tế làm trọng tâm, khẳng định sức sống của chủ nghĩa xã hội.`,
};

#!/usr/bin/env python3
"""Write the June 2026 language school catalog TSV source files."""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'data'

BRANCH_HEADER = (
    'school_name_en\tbranch\tcountry\tschool_name_ar\thas_online\tabout_en\tabout_ar\t'
    'accreditations\tnew_year_close_from\tnew_year_close_to\tlogo_HQ'
)

BRANCH_ROWS = [
    (
        'Anglo Continental', 'Bournemouth', 'UK', 'معهد أنجلو كونتيننتال', 'yes',
        'Anglo-Continental is an English language school with more than 75 years of expertise that has been approved by the British Council.  It is one of the top English language schools in England by providing fully involved English language instruction.  Located in Bournemouth on the south coast of England, Anglo-Continental is a member of English UK and provides excellent education with a rich history. Bournemouth provides immersive English practice within a safe, welcoming coastal student community. The vibrant seaside town also offers seven miles of sandy beaches, watersports, and beautiful cliffside gardens.',
        'معهد أنجلو كونتيننتال هي مدرسة لتعليم اللغة الإنجليزية تتمتع بخبرة تزيد عن 75 عامًا، وهي معتمدة من المجلس الثقافي البريطاني. تُعدّ من أفضل مدارس اللغة الإنجليزية في إنجلترا، حيث تُقدّم تعليمًا شاملًا ومتكاملًا للغة الإنجليزية. تقع المدرسة في بورنموث على الساحل الجنوبي لإنجلترا، وهي عضو في منظمة English UK، وتُقدّم تعليمًا متميزًا بتاريخ عريق. توفر بورنموث بيئة مثالية لممارسة اللغة الإنجليزية ضمن مجتمع طلابي ساحلي آمن ومرحب. كما تتميز هذه المدينة الساحلية النابضة بالحياة بشواطئها الرملية الممتدة على سبعة أميال، وتوفر رياضات مائية متنوعة، وحدائق خلابة على سفوح الجبال.',
        'British Council, IELTS Test Centre, EnglishUK', '19/12/2026', '03/01/2027',
        'https://www.anglo-continental.com/wp-content/themes/anglo/assets/img/anglo-logo@2x.png',
    ),
    (
        'Atlas Language School', 'Dublin', 'IE', 'معهد أطلس لانجويج', 'no',
        'Since its founding in Dublin in 2003, Atlas Language School has expanded from a one-room school to become one of Ireland\'s biggest providers of language instruction. They provide general English courses, as well as exam preparation, executive English, teacher training, work placements, high school placements, and group programs. They are dedicated to giving each student an exceptionally high standard of quality in every way. Dublin provides complete English immersion within an exceptionally friendly, native-speaking environment. The compact city also offers a lively social scene packed with coastal adventures and history.',
        'منذ تأسيسها في دبلن عام ٢٠٠٣، توسعت مدرسة أطلس للغات من مدرسة صغيرة ذات غرفة واحدة لتصبح واحدة من أكبر مؤسسات تعليم اللغات في أيرلندا. تقدم المدرسة دورات في اللغة الإنجليزية العامة، بالإضافة إلى دورات تحضيرية للامتحانات، ودورات اللغة الإنجليزية التنفيذية، وتدريب المعلمين، وفرص التدريب العملي، وفرص الالتحاق بالمدارس الثانوية، وبرامج جماعية. وتلتزم المدرسة بتقديم أعلى مستويات الجودة لكل طالب في جميع جوانب التعليم. توفر دبلن بيئة غامرة باللغة الإنجليزية في جوٍّ ودود للغاية، يتحدث سكانها الأصليون اللغة الإنجليزية. كما تتميز هذه المدينة الصغيرة بحياة اجتماعية نابضة بالحيوية، تزخر بالمغامرات الساحلية والتاريخ العريق.',
        'British Council, LangaugeCert, ST Star English Language School Europe 2025', '21/12/2026', '03/01/2027',
        'https://globallinkstudies.com/wp-content/uploads/Atlas-Language-School.webp',
    ),
    (
        'Atlas Language School', 'Liverpool', 'UK', 'معهد أطلس لانجويج', 'no',
        'Atlas Language School is located on Queen Square, placing it right in the heart of the exciting and dynamic city centre of Liverpool. This cosmopolitan, dynamic, and exciting city is famous for its warm welcome, making it the perfect location for English language students to feel at home right from the very beginning. The campus is in walking distance of Liverpool Lime Street Station and Liverpool ONE, the premier shopping, entertainment, and dining destination in the heart of the city. Whatever the length of stay, whether it is for a few weeks or months, Atlas Liverpool is the perfect location for English language students. Liverpool provides immersive English practice within a famously welcoming, conversational native-speaking community. The historic maritime city also offers legendary football culture, world-class museums, and beautiful waterfront parks.',
        'تقع المدرسة في ساحة الملكة، في قلب مدينة ليفربول النابضة بالحياة. تشتهر هذه المدينة العالمية بكرم ضيافتها، مما يجعلها المكان الأمثل لطلاب اللغة الإنجليزية ليشعروا وكأنهم في وطنهم منذ البداية. يقع الحرم الجامعي على بُعد خطوات من محطة ليفربول لايم ستريت وليفربول ون، الوجهة الأولى للتسوق والترفيه وتناول الطعام في قلب المدينة. مهما كانت مدة الإقامة، سواءً لبضعة أسابيع أو أشهر، فإن أطلس ليفربول هي الخيار الأمثل لطلاب اللغة الإنجليزية. توفر ليفربول بيئة غنية لممارسة اللغة الإنجليزية ضمن مجتمع ناطق بها كلغة أم، يتميز بكرم ضيافته وحسن تواصله. كما تزخر هذه المدينة الساحلية التاريخية بثقافة كروية عريقة، ومتاحف عالمية المستوى، وحدائق ساحلية خلابة.',
        'British Council, LangaugeCert, ST Star English Language School Europe 2025', '21/12/2026', '03/01/2027',
        'https://globallinkstudies.com/wp-content/uploads/Atlas-Language-School.webp',
    ),
    (
        'Atlas Language School', 'Malta', 'MT', 'معهد أطلس لانجويج', 'no',
        'Atlas Language School in Malta is a language school situated in Pembroke, a beautiful seaside town on the east coast of Malta with breathtaking views out over the Mediterranean Sea. The school has large, bright classrooms, a fully equipped cafe area, study area, and breathtaking views out over the sea! Atlas Malta is a beautiful boutique school that is situated within walking distance to all the attractions, making it the perfect location to use as your starting point to explore this beautiful island. Malta provides official English-speaking immersion within a sunny, exceptionally safe Mediterranean environment. The historic island city offers beautiful sandy beaches, ancient fortress exploration, and diverse water sports.',
        'أطلس مالطا هي مدرسة لغات تقع في بيمبروك، وهي مدينة ساحلية خلابة على الساحل الشرقي لمالطا، تتميز بإطلالات ساحرة على البحر الأبيض المتوسط. تضم المدرسة فصولًا دراسية واسعة ومشرقة، ومقهى مجهزًا بالكامل، ومنطقة مخصصة للدراسة، وإطلالات خلابة على البحر! أطلس مالطا مدرسة بوتيكية رائعة تقع على بُعد مسافة قصيرة سيرًا على الأقدام من جميع المعالم السياحية، مما يجعلها الموقع الأمثل كنقطة انطلاق لاستكشاف هذه الجزيرة الجميلة. توفر مالطا بيئة تعليمية رسمية باللغة الإنجليزية في جو مشمس وآمن للغاية على البحر الأبيض المتوسط. تقدم هذه المدينة التاريخية شواطئ رملية خلابة، وفرصًا لاستكشاف القلاع القديمة، بالإضافة إلى مجموعة متنوعة من الرياضات المائية.',
        'British Council, LangaugeCert, ILAC, ST Star English Language School Europe 2025', '21/12/2026', '03/01/2027',
        'https://globallinkstudies.com/wp-content/uploads/Atlas-Language-School.webp',
    ),
    (
        'Bright School Of English', 'Bournemouth', 'UK', 'معهد برايت للغة الإنجليزية', 'no',
        'Bright School of English is situated in the heart of Bournemouth and holds accreditation from the British Council. Acquiring English skills may help you secure a superior position in a globalised environment. Perhaps you wish to immerse yourself in a different culture and advance your education. The School invites people starting at age 16, with no maximum age restriction; most of its students are adults. Bournemouth is a lively town famous for its seven miles of sandy beaches and beautiful shoreline. It provides a vibrant environment teeming with stores, a wide range of eateries, and an amazing nightlife. Moreover, the town is surrounded by stunning countryside and the renowned Jurassic Coast, guaranteeing that students consistently have plenty of activities and attractions to experience while they are there.',
        'تقع مدرسة برايت للغة الإنجليزية في قلب مدينة بورنموث، وهي معتمدة من المجلس الثقافي البريطاني. قد يساعدك اكتساب مهارات اللغة الإنجليزية في الحصول على وظيفة مرموقة في بيئة عالمية. ربما ترغب في الانغماس في ثقافة مختلفة والارتقاء بمستوى تعليمك. تستقبل المدرسة الطلاب ابتداءً من سن 16 عامًا، دون حد أقصى للعمر؛ ومعظم طلابها من البالغين. بورنموث مدينة نابضة بالحياة ومتنوعة، تشتهر بشواطئها الرملية الممتدة على سبعة أميال وساحلها الخلاب. توفر المدينة بيئة حيوية تزخر بالمتاجر والمطاعم المتنوعة، فضلاً عن حياة ليلية رائعة. علاوة على ذلك، تحيط بالمدينة مناظر طبيعية خلابة وساحل الجوراسي الشهير، مما يضمن للطلاب وفرة من الأنشطة والمعالم السياحية التي يمكنهم الاستمتاع بها أثناء إقامتهم هناك.',
        'British Council, English UK', '18/12/2026', '03/01/2027',
        'https://www.brightenglishschool.com/template/images/logo.png',
    ),
    (
        'Central Language School', 'Cambridge', 'UK', 'معهد سنترال للغات', 'no',
        'Central Language School (CLS) is a friendly academy located in the historic heart of Cambridge, UK, just steps from the University\'s famous colleges. Since 1996, the school has provided a personalized learning environment focused on helping students succeed in a scholarly atmosphere. Cambridge offers an iconic backdrop of beautiful architecture and scenic riverside views. CLS is accredited by the British Council and specializes in General and Intensive English, offering a supportive community for international students to improve their language skills while experiencing English culture.',
        'تأسست مدرسة سنترال لانجوج سكول (CLS) عام 1996، وهي مدرسة عريقة تقع في قلب مدينة كامبريدج التاريخية، على بُعد خطوات من كليات الجامعة الشهيرة. تتميز المدرسة بأجوائها الودية والهادئة التي توفر بيئة تعليمية مخصصة تساعد الطلاب على النجاح. تعد كامبريدج وجهة مثالية للدراسة بفضل عمارتها الخلابة ومناظرها الطبيعية على ضفاف النهر. المدرسة معتمدة من المجلس الثقافي البريطاني، وتتخصص في تقديم دورات اللغة الإنجليزية العامة والمكثفة، مما يمنح الطلاب الدوليين فرصة لتطوير مهاراتهم اللغوية أثناء معايشة الثقافة الإنجليزية الأصيلة.',
        'British Council, English UK', '18/12/2026', '06/01/2027',
        'https://www.centrallanguageschool.com/wp-content/uploads/2025/03/cls-logo-colour.svg',
    ),
    (
        'Eurospeak Language School', 'Southampton', 'UK', 'معهد يوروسبيك لتعليم اللغات', 'no',
        'Eurospeak is a renowned language institution offering a variety of top-notch English programs, featuring in-depth General English, Cambridge exam preparation, and specialized IELTS training courses. The Southampton campus offers outstanding student facilities, including well-lit classrooms, a student lounge, and necessary learning resources in a friendly academic setting. Located in a historic, four-story listed building, this particular branch started operations in October 2018 and is positioned directly opposite Watts Park, the largest park in the vicinity. The school is very convenient, located only a five-minute walk from Southampton Central train station and the lively city center. Additionally, Southampton is a vibrant, eco-friendly university city that draws a diverse international student population, providing ample recreational areas such as Southampton Common for relaxation and summer events, making it a perfect coastal location for education.',
        'يوروسبيك مؤسسة لغوية مرموقة تقدم مجموعة متنوعة من برامج اللغة الإنجليزية المتميزة، بما في ذلك دورات متعمقة في اللغة الإنجليزية العامة، والتحضير لامتحانات كامبريدج، ودورات تدريبية متخصصة في اختبار IELTS. يوفر فرع ساوثهامبتون مرافق طلابية رائعة، تشمل قاعات دراسية مضاءة جيدًا، وصالة استراحة للطلاب، وموارد تعليمية ضرورية في بيئة أكاديمية ودية. يقع هذا الفرع تحديدًا في مبنى تاريخي مدرج مكون من أربعة طوابق، وقد بدأ عملياته في أكتوبر 2018، ويقع مباشرةً مقابل حديقة واتس، أكبر حديقة في المنطقة. يتميز موقع المدرسة بسهولة الوصول إليه، حيث لا يبعد سوى خمس دقائق سيرًا على الأقدام عن محطة قطار ساوثهامبتون المركزية ومركز المدينة النابض بالحياة. إضافةً إلى ذلك، تُعد ساوثهامبتون مدينة جامعية حيوية وصديقة للبيئة، تجذب إليها طلابًا دوليين متنوعين، وتوفر مساحات ترفيهية واسعة مثل ساوثهامبتون كومون للاسترخاء وإقامة الفعاليات الصيفية، مما يجعلها موقعًا ساحليًا مثاليًا للدراسة.',
        'British Council, ISI', '19/12/2026', '04/01/2027',
        'https://eurospeak.ac.uk/wp-content/uploads/2024/06/logo_black-removebg-preview.png',
    ),
    (
        'Eurospeak Language School', 'Reading', 'UK', 'معهد يوروسبيك لتعليم اللغات', 'no',
        'Eurospeak is a renowned language school with over 30 years of experience delivering English language education that adheres to British Council standards and is acknowledged for outstanding teaching by the Independent Schools Inspectorate. Its Reading branch offers outstanding student resources, showcasing a wide range of courses from General English to professional exam prep in a setting created for student achievement. Situated in the lively town center, this particular campus is ideally positioned within walking distance of shopping venues, neighborhood cafes, and key public transportation links. Additionally, the historic and large town of Reading provides students with numerous social and cultural attractions, enabling them to conveniently visit the renowned Oracle shopping centre, Reading Museum, Broad Street Mall, the Hexagon Performing Arts Centre, and the ancient Reading Abbey ruins, all within a brief walking distance.',
        'يوروسبيك مدرسة لغات مرموقة تتمتع بخبرة تزيد عن 30 عامًا في تقديم تعليم اللغة الإنجليزية وفقًا لمعايير المجلس الثقافي البريطاني، وحائزة على تقدير هيئة تفتيش المدارس المستقلة لجودة تدريسها المتميزة. يقدم فرعها في ريدينغ موارد طلابية استثنائية، حيث يعرض مجموعة واسعة من الدورات، بدءًا من اللغة الإنجليزية العامة وصولًا إلى التحضير للامتحانات المهنية، في بيئة مصممة خصيصًا لتحقيق النجاح. يقع هذا الفرع في قلب المدينة النابض بالحياة، ويتميز بموقع مثالي على بُعد خطوات من مراكز التسوق والمقاهي المحلية ومحطات النقل العام الرئيسية. بالإضافة إلى ذلك، توفر مدينة ريدينغ التاريخية والواسعة للطلاب العديد من المعالم الاجتماعية والثقافية، مما يتيح لهم زيارة مركز أوراكل للتسوق الشهير، ومتحف ريدينغ، وبرود ستريت مول، ومركز هيكساغون للفنون الأدائية، وأطلال دير ريدينغ القديم، وكلها على بُعد مسافة قصيرة سيرًا على الأقدام.',
        'British Council, ISI', '19/12/2026', '04/01/2027',
        'https://eurospeak.ac.uk/wp-content/uploads/2024/06/logo_black-removebg-preview.png',
    ),
]

COURSE_HEADER = (
    'school_name\tbranch\tcountry\tcourse_type\tcourse_name_from_school\thrs_week\tLsn_week\t'
    'min_level\tmin_age\tmaterial_books_fee\tregestration_admin_fee\tName_of_mandatory_additional_fee\t'
    'additional_fee\tpromotion_%\tpromo_from\tpromo_to\tw_cat1\tfees1\tw_cat2\tfees2\tw_cat3\tfees3\t'
    'w_cat4\tfees4\tw_cat5\tfees5'
)

COURSE_ROWS = [
    ['Anglo Continental','Bournemouth','UK','General English','G.20','15','20','A1','16','0','0','0','0','15','01/01/2026','31/12/2026','1','390.00','3','300.00','20','269.00','21','260.00','',''],
    ['Anglo Continental','Bournemouth','UK','Intensive English','G.30','22.5','30','A1','16','0','0','0','0','15','01/01/2026','31/12/2026','1','510.00','3','420.00','20','369.00','21','360.00','',''],
    ['Anglo Continental','Bournemouth','UK','IELTS Exam Preparation','X.30','22.5','30','A2','16','0','0','0','0','15','01/01/2026','31/12/2026','1','530.00','3','475.00','8','447.50','12','438.33','13','420.00'],
    ['Anglo Continental','Bournemouth','UK','Academic English','A.30','22.5','30','A1','16','0','0','0','0','','','','1','393.75','21','375.00','','','','','',''],
    ['Atlas Language School','Dublin','IE','General English','GE20','16','20','A1','16','40','75','0','0','','','','1','300.00','9','270.00','17','240.00','','','',''],
    ['Atlas Language School','Dublin','IE','Intensive English','GE26','23','30','A1','16','40','75','0','0','','','','1','365.00','9','335.00','17','305.00','','','',''],
    ['Atlas Language School','Dublin','IE','IELTS Exam Preparation','GE20 + IELTS Exam Prep','16','20','A2','16','40','75','0','0','','','','1','325.00','9','290.00','17','260.00','','','',''],
    ['Atlas Language School','Liverpool','UK','General English','General English Fluency GE20','15','20','A1','16','40','50','0','0','','','','1','200.00','9','190.00','17','180.00','','','',''],
    ['Atlas Language School','Liverpool','UK','Intensive English','General English Fluency + Conversation GE26','21','30','A1','16','40','50','0','0','','','','1','265.00','9','255.00','17','275.00','','','',''],
    ['Atlas Language School','Liverpool','UK','IELTS Exam Preparation','GE20 + IELTS Exam Prep','21','30','A2','16','40','50','0','0','','','','1','265.00','9','255.00','17','275.00','','','',''],
    ['Atlas Language School','Malta','MT','General English','General English Fluency GE20','15','20','A1','16','40','75','0','0','','','','1','200.00','9','180.00','17','160.00','','','',''],
    ['Atlas Language School','Malta','MT','Intensive English','General English Fluency + Conversation GE26','23','30','A1','16','40','75','0','0','','','','1','260.00','9','240.00','17','220.00','','','',''],
    ['Atlas Language School','Malta','MT','IELTS Exam Preparation','GE20 + IELTS Exam Prep','23','30','A2','16','40','75','0','0','','','','1','260.00','9','240.00','17','220.00','','','',''],
    ['Bright School Of English','Bournemouth','UK','General English','General English 15 hours','15','20','A1','16','0','0','0','0','20','16/09/2025','31/12/2026','1','275.00','13','270.00','16','260.00','','','',''],
    ['Bright School Of English','Bournemouth','UK','Intensive English','General English 20 hours','20','25','A1','16','0','0','0','0','20','16/09/2025','31/12/2026','1','345.00','13','340.00','16','330.00','','','',''],
    ['Bright School Of English','Bournemouth','UK','IELTS Exam Preparation','General English + IELTS','20','25','B2','16','0','0','0','0','20','16/09/2025','31/12/2026','1','380.00','13','370.00','16','360.00','','','',''],
    ['Central Language School','Cambridge','UK','General English','General English','15','20','A1','18','0','0','0','0','','','','1','230.00','4','218.50','10','207.00','16','195.50','24','184.00'],
    ['Central Language School','Cambridge','UK','Intensive English','Intensive English','21','25','A1','18','0','0','0','0','','','','1','295.00','4','275.50','10','261.00','16','246.50','24','232.00'],
    ['Eurospeak Language School','Southampton','UK','General English','General English Course','15','15','A1','18','40','60','0','0','','','','1','150.00','5','140.00','11','130.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','Semi-Intensive English','Semi-Intensive English','19','19','A1','18','40','60','0','0','','','','1','190.00','5','178.00','11','165.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','Intensive English','Intensive English','21','21','A1','18','40','60','0','0','','','','1','210.00','5','196.00','11','182.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','Super-Intensive English','Super-Intensive English','23','23','A1','18','40','60','0','0','','','','1','229.00','5','213.00','11','198.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','Super-Intensive English','Super-Intensive English','25','25','A1','18','40','60','0','0','','','','1','250.00','5','233.00','11','217.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','IELTS Exam Preparation','IELTS Preparation','15','15','B1','18','40','60','0','0','','','','1','150.00','5','140.00','11','130.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','IELTS Exam Preparation','Semi-Intensive IELTS Preparation','19','19','B1','18','40','60','0','0','','','','1','190.00','5','178.00','11','165.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','IELTS Exam Preparation','Intensive IELTS Preparation','21','21','B1','18','40','60','0','0','','','','1','210.00','5','196.00','11','182.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','IELTS Exam Preparation','Super-Intensive IELTS Preparation','23','23','B1','18','40','60','0','0','','','','1','229.00','5','213.00','11','198.00','','','',''],
    ['Eurospeak Language School','Southampton','UK','IELTS Exam Preparation','Super-Intensive IELTS Preparation','25','25','B1','18','40','60','0','0','','','','1','250.00','5','233.00','11','217.00','','','',''],
    ['Eurospeak Language School','Reading','UK','General English','General English Course','15','15','A1','18','40','60','0','0','','','','1','150.00','5','140.00','11','130.00','','','',''],
    ['Eurospeak Language School','Reading','UK','Semi-Intensive English','Semi-Intensive English','19','19','A1','18','40','60','0','0','','','','1','190.00','5','178.00','11','165.00','','','',''],
    ['Eurospeak Language School','Reading','UK','Intensive English','Intensive English','21','21','A1','18','40','60','0','0','','','','1','210.00','5','196.00','11','182.00','','','',''],
    ['Eurospeak Language School','Reading','UK','Super-Intensive English','Super-Intensive English','23','23','A1','18','40','60','0','0','','','','1','229.00','5','213.00','11','198.00','','','',''],
    ['Eurospeak Language School','Reading','UK','Super-Intensive English','Super-Intensive English','25','25','A1','18','40','60','0','0','','','','1','250.00','5','233.00','11','217.00','','','',''],
    ['Eurospeak Language School','Reading','UK','IELTS Exam Preparation','IELTS Preparation','15','15','B1','18','40','60','0','0','','','','1','150.00','5','140.00','11','130.00','','','',''],
    ['Eurospeak Language School','Reading','UK','IELTS Exam Preparation','Semi-Intensive IELTS Preparation','19','19','B1','18','40','60','0','0','','','','1','190.00','5','178.00','11','165.00','','','',''],
    ['Eurospeak Language School','Reading','UK','IELTS Exam Preparation','Intensive IELTS Preparation','21','21','B1','18','40','60','0','0','','','','1','210.00','5','196.00','11','182.00','','','',''],
    ['Eurospeak Language School','Reading','UK','IELTS Exam Preparation','Super-Intensive IELTS Preparation','23','23','B1','18','40','60','0','0','','','','1','229.00','5','213.00','11','198.00','','','',''],
    ['Eurospeak Language School','Reading','UK','IELTS Exam Preparation','Super-Intensive IELTS Preparation','25','25','B1','18','40','60','0','0','','','','1','250.00','5','233.00','11','217.00','','','',''],
]

ACC_HEADER = (
    'school_name\tbranch\tcountry\tacc_type\tname_of_acc\tbedroom\tbathroom\tmeal\tfee_week\t'
    'admin_fees\tsecurity_deposit\tmin_age\tunder_18_supp_fee\tsummer_supp_fee\tsummer_start_date\t'
    'summer_end_date\twinter_supp_fee\twinter_start_date\twinter_end_date\tname_other_supp\t'
    'other_supp_fees\tother_start_date\tother_end_date'
)

ACC_ROWS = [
    ['Anglo Continental','Bournemouth','UK','Homestay','Homestay','Single','Shared','HB','205','80','0','16','30','75','20/06/2026','08/08/2026','','','','','','',''],
    ['Anglo Continental','Bournemouth','UK','Homestay','Homestay','Twin','Shared','HB','205','80','0','16','0','75','20/06/2026','08/08/2026','','','','','','',''],
    ['Anglo Continental','Bournemouth','UK','Homestay','Homestay','Single','Private','HB','260','80','0','18','30','75','20/06/2026','08/08/2026','','','','','','',''],
    ['Anglo Continental','Bournemouth','UK','Homestay','Homestay','Single','Shared','SC','190','80','0','18','0','75','20/06/2026','08/08/2026','','','','','','',''],
    ['Anglo Continental','Bournemouth','UK','Residence','Skyline Residence','Single','Private','SC','200','190','0','18','0','','','','','','','','','',''],
    ['Anglo Continental','Bournemouth','UK','Residence','Oxford Point Residence','Single','Private','SC','225','190','0','18','0','','','','','','','','','',''],
    ['Atlas Language School','Dublin','IE','Homestay','Homestay','Single','Shared','HB','295','75','0','16','0','40','13/06/2026','05/09/2026','50','19/12/2026','02/01/2027','','','',''],
    ['Atlas Language School','Dublin','IE','Homestay','Homestay','Single','Shared','SC','270','75','0','16','0','40','13/06/2026','06/09/2026','50','19/12/2026','02/01/2027','','','',''],
    ['Atlas Language School','Dublin','IE','Residence','Atlas Rathmines','Single','Private','HB','395','75','0','16','0','','','','','','','','','',''],
    ['Atlas Language School','Dublin','IE','Residence','Atlas Rathmines','Twin','Private','HB','395','75','0','16','0','','','','','','','','','',''],
    ['Atlas Language School','Liverpool','UK','Homestay','Homestay','Single','Shared','HB','210','35','0','16','0','30','06/06/2026','06/09/2026','40','19/12/2026','02/01/2027','','','',''],
    ['Atlas Language School','Liverpool','UK','Homestay','Homestay','Single','Shared','FB','230','35','0','16','0','30','06/06/2026','06/09/2026','40','19/12/2026','02/01/2027','','','',''],
    ['Atlas Language School','Liverpool','UK','Residence','Moorfield Residence','Single','Private','SC','195','35','0','16','0','30','06/06/2026','06/09/2026','','','','','','',''],
    ['Atlas Language School','Liverpool','UK','Residence','Moorfield Residence Premium','Single','Private','SC','205','35','0','16','0','30','06/06/2026','06/09/2026','','','','','','',''],
    ['Atlas Language School','Malta','MT','Homestay','Homestay','Single','Shared','HB','350','75','100','16','30','50','13/06/2026','06/09/2026','50','20/12/2026','02/01/2027','','','',''],
    ['Atlas Language School','Malta','MT','Furnished Apartment','Apartment','Single','Shared','SC','390','75','100','18','30','50','13/06/2026','06/09/2026','','','','','','',''],
    ['Atlas Language School','Malta','MT','Furnished Apartment','Apartment','Single','Private','SC','490','75','100','18','30','50','13/06/2026','06/09/2026','','','','','','',''],
    ['Atlas Language School','Malta','MT','Furnished Apartment','Apartment','Twin','Shared','SC','220','75','100','18','30','50','13/06/2026','06/09/2026','','','','','','',''],
    ['Atlas Language School','Malta','MT','Furnished Apartment','Apartment','Twin','Private','SC','290','75','100','18','30','50','13/06/2026','06/09/2026','','','','','','',''],
    ['Bright School Of English','Bournemouth','UK','Homestay','Homestay Single Room','Single','Shared','HB','210','0','0','16','0','60','01/06/2026','31/08/2026','','','','','','',''],
    ['Bright School Of English','Bournemouth','UK','Homestay','Homestay Twin Room','Twin','Shared','HB','200','0','0','16','0','30','01/06/2026','31/08/2026','','','','','','',''],
    ['Bright School Of English','Bournemouth','UK','Residence','Residence Single Room','Single','Private','SC','250','0','150','18','0','','','','','','','Academic year','100','06/09/2026','31/12/2026'],
    ['Central Language School','Cambridge','UK','Homestay','Homestay','Single','Shared','HB','215','60','0','18','','','','','','','','','','',''],
    ['Central Language School','Cambridge','UK','Homestay','Homestay','Single','Shared','SC','160','60','0','18','','','','','','','','','','',''],
    ['Eurospeak Language School','Southampton','UK','Homestay','Homestay Accommodation','Single','Shared','HB','205','60','0','18','0','','','','','','','','','',''],
    ['Eurospeak Language School','Reading','UK','Homestay','Homestay Accommodation','Single','Shared','HB','300','60','0','18','0','','','','','','','','','',''],
    ['Eurospeak Language School','Reading','UK','Homestay','Homestay Accommodation','Twin','Shared','HB','280','60','0','18','0','','','','','','','','','',''],
]

PICKUP_HEADER = (
    'school_name\tbranch\tcountry\tpickup_location_1\tfee_1\tpickup_location_2\tfee_2\t'
    'pickup_location_3\tfee_3\tpickup_location_4\tfee_4\tpickup_location_5\tfee_5\t'
    'pickup_location_6\tfee_6\tpickup_location_7\tfee_7'
)

PICKUP_ROWS = [
    ['Anglo Continental','Bournemouth','UK','London Heathrow Airport','80','London Gatwick Airport','260','London Stansted  Airport','340','London Luton Airport','365','Southampton Airport','145','Bournemouth Airport','70','-',''],
    ['Atlas Language School','Dublin','IR','Airport transfer','100','','','','','','','','','','','',''],
    ['Atlas Language School','Liverpool','UK','Liverpool Airport','60','Manchester Airport','95','','','','','','','','','',''],
    ['Atlas Language School','Malta','MT','Airport transfer','40','','','','','','','','','','','',''],
    ['Bright School Of English','Bournemouth','UK','London Heathrow Airport','260','London Gatwick Airport','270','London Stansted  Airport','320','Bournemouth Airport','40','Southampton Airport','70','London Luton Airport','290','Central London Airport','280'],
    ['Eurospeak Language School','Southampton','UK','Heathrow Airport','200','Gatwick Airport','200','Southampton Airport','85','','','','','','','',''],
    ['Eurospeak Language School','Reading','UK','Heathrow Airport','100','Gatwick Airport','150','','','','','','','','','',''],
    ['Central Language School','Cambridge','UK','Heathrow Airport','270','','','','','','','','','','','',''],
]


def write_tsv(path: Path, header: str, rows: list) -> None:
    lines = [header]
    for row in rows:
        if isinstance(row, tuple):
            lines.append('\t'.join(row))
        else:
            lines.append('\t'.join(str(cell) for cell in row))
    path.write_text('\n'.join(lines) + '\n', encoding='utf-8')


def main() -> int:
    write_tsv(ROOT / 'language_school_branches_raw.tsv', BRANCH_HEADER, BRANCH_ROWS)
    write_tsv(ROOT / 'language_school_courses_raw.tsv', COURSE_HEADER, COURSE_ROWS)
    write_tsv(ROOT / 'language_school_accommodations_raw.tsv', ACC_HEADER, ACC_ROWS)
    write_tsv(ROOT / 'language_school_pickups_raw.tsv', PICKUP_HEADER, PICKUP_ROWS)
    (ROOT / 'language_school_insurances.json').write_text('[]\n', encoding='utf-8')
    (ROOT / 'language_school_insurances_raw.tsv').write_text('school_name\tbranch\tcountry\tweekly_fee\tadmin_fee\tis_mandatory\n', encoding='utf-8')
    print('Wrote catalog TSV source files')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())

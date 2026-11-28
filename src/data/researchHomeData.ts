import { AppLanguage } from '../types';
import spacedRepetitionImg from '../assets/images/featured_spaced_repetition_1795847990932.jpg';
import zettelkastenImg from '../assets/images/featured_zettelkasten_1795847994112.jpg';
import attentionRestorationImg from '../assets/images/featured_attention_restoration_1795847996089.jpg';
import printingPressImg from '../assets/images/featured_printing_press_1795847994956.jpg';
import flowStateImg from '../assets/images/featured_flow_state_1795847995371.jpg';

export const FEATURED_ARTICLE_IMAGES: Record<string, string> = {
  'Spaced repetition': spacedRepetitionImg,
  Zettelkasten: zettelkastenImg,
  'Attention restoration theory': attentionRestorationImg,
  'Printing press': printingPressImg,
  'Flow (psychology)': flowStateImg
};

export interface FeaturedArticleItem {
  wikiTitle: string;
  title: string;
  category: string;
  summary: string;
}

export interface ResearchHomeCopy {
  heading: string;
  searchPlaceholder: string;
  searchAction: string;
  quickTopicsLabel: string;
  featuredTitle: string;
  homeTooltip: string;
  quickTopics: { label: string; wikiTitle: string }[];
  featured: FeaturedArticleItem[];
}

export const RESEARCH_HOME_DATA: Record<AppLanguage, ResearchHomeCopy> = {
  en: {
    heading: 'What are you researching?',
    searchPlaceholder: 'Search Wikipedia, papers, or archives…',
    searchAction: 'Search',
    quickTopicsLabel: 'Try exploring',
    featuredTitle: 'Featured Articles',
    homeTooltip: 'Browser Home',
    quickTopics: [
      { label: 'Quantum computing', wikiTitle: 'Quantum computing' },
      { label: 'Stoicism', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'Cognitive bias', wikiTitle: 'Cognitive bias' },
      { label: 'Urban planning', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'Spaced repetition',
        category: 'Cognitive Science',
        summary: 'How expanding review intervals strengthen long-term memory and reduce forgetting.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'Zettelkasten',
        category: 'Knowledge Systems',
        summary: 'The interconnected slip-box method used by scholars to link permanent research notes.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'Attention restoration theory',
        category: 'Psychology',
        summary: 'Why natural environments replenish focus and help recover from sustained mental fatigue.'
      },
      {
        wikiTitle: 'Printing press',
        title: 'History of the printing press',
        category: 'History',
        summary: 'How movable type accelerated scientific publishing, literacy, and modern scholarship.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'Flow state in deep work',
        category: 'Psychology',
        summary: 'The cognitive mechanics of full absorption during creative and analytical thinking.'
      }
    ]
  },
  hi: {
    heading: 'आज आप क्या शोध कर रहे हैं?',
    searchPlaceholder: 'विकिपीडिया, शोध पत्र या आर्काइव खोजें…',
    searchAction: 'खोजें',
    quickTopicsLabel: 'इन्हें खोजें',
    featuredTitle: 'चुनिंदा लेख',
    homeTooltip: 'होम पेज',
    quickTopics: [
      { label: 'क्वांटम कंप्यूटिंग', wikiTitle: 'Quantum computing' },
      { label: 'स्टोइसिज़्म', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'संज्ञानात्मक पूर्वाग्रह', wikiTitle: 'Cognitive bias' },
      { label: 'शहरी नियोजन', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'स्पेस्ड रिपीटिशन (अंतराल पुनरावृत्ति)',
        category: 'संज्ञानात्मक विज्ञान',
        summary: 'तय अंतराल पर दोहराने से दीर्घकालिक स्मृति कैसे मजबूत होती है।'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'ज़ेटेलकास्टेन प्रणाली',
        category: 'ज्ञान प्रबंधन',
        summary: 'शोध नोट्स को आपस में जोड़कर नए विचार बनाने की प्रसिद्ध स्लिप-बॉक्स पद्धति।'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'ध्यान पुनर्स्थापना सिद्धांत',
        category: 'मनोविज्ञान',
        summary: 'प्राकृतिक वातावरण एकाग्रता बढ़ाने और मानसिक थकान कम करने में कैसे मदद करता है।'
      },
      {
        wikiTitle: 'Printing press',
        title: 'छापाखाने का इतिहास',
        category: 'इतिहास',
        summary: 'प्रिंटिंग प्रेस ने विज्ञान, साक्षरता और आधुनिक शोध को कैसे बदल दिया।'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'गहन एकाग्रता और फ्लो अवस्था',
        category: 'मनोविज्ञान',
        summary: 'रचनात्मक और विश्लेषणात्मक कार्य के दौरान पूर्ण तल्लीनता का विज्ञान।'
      }
    ]
  },
  es: {
    heading: '¿Qué estás investigando?',
    searchPlaceholder: 'Buscar en Wikipedia, artículos o archivos…',
    searchAction: 'Buscar',
    quickTopicsLabel: 'Prueba explorar',
    featuredTitle: 'Artículos destacados',
    homeTooltip: 'Inicio del navegador',
    quickTopics: [
      { label: 'Computación cuántica', wikiTitle: 'Quantum computing' },
      { label: 'Estoicismo', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'Sesgo cognitivo', wikiTitle: 'Cognitive bias' },
      { label: 'Urbanismo', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'Repetición espaciada',
        category: 'Ciencia cognitiva',
        summary: 'Cómo los intervalos de repaso fortalecen la memoria a largo plazo.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'Método Zettelkasten',
        category: 'Gestión del conocimiento',
        summary: 'El sistema de fichas enlazadas para conectar notas permanentes de investigación.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'Teoría de la restauración de la atención',
        category: 'Psicología',
        summary: 'Por qué los entornos naturales recuperan el enfoque tras la fatiga mental.'
      },
      {
        wikiTitle: 'Printing press',
        title: 'Historia de la imprenta',
        category: 'Historia',
        summary: 'Cómo los tipos móviles transformaron la ciencia, la lectura y el debate público.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'Estado de flujo',
        category: 'Psicología',
        summary: 'La mecánica cognitiva de la concentración profunda en el trabajo creativo.'
      }
    ]
  },
  fr: {
    heading: 'Que recherchez-vous ?',
    searchPlaceholder: 'Rechercher sur Wikipédia, articles ou archives…',
    searchAction: 'Rechercher',
    quickTopicsLabel: 'À explorer',
    featuredTitle: 'Articles à la une',
    homeTooltip: 'Accueil du navigateur',
    quickTopics: [
      { label: 'Informatique quantique', wikiTitle: 'Quantum computing' },
      { label: 'Stoïcisme', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'Biais cognitif', wikiTitle: 'Cognitive bias' },
      { label: 'Urbanisme', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'Répétition espacée',
        category: 'Sciences cognitives',
        summary: 'Comment les intervalles de révision renforcent durablement la mémoire.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'Méthode Zettelkasten',
        category: 'Gestion des connaissances',
        summary: 'La méthode de fiches reliées pour structurer une pensée de recherche.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'Théorie de la restauration de l’attention',
        category: 'Psychologie',
        summary: 'Pourquoi les environnements naturels apaisent la fatigue mentale et restaurent le focus.'
      },
      {
        wikiTitle: 'Printing press',
        title: 'Histoire de l’imprimerie',
        category: 'Histoire',
        summary: 'Comment les caractères mobiles ont bouleversé la diffusion du savoir scientifique.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'L’état de flow',
        category: 'Psychologie',
        summary: 'Les mécanismes de l’absorption profonde dans le travail analytique et créatif.'
      }
    ]
  },
  de: {
    heading: 'Wonach forschen Sie heute?',
    searchPlaceholder: 'Wikipedia, Studien oder Archive durchsuchen…',
    searchAction: 'Suchen',
    quickTopicsLabel: 'Themen entdecken',
    featuredTitle: 'Empfohlene Artikel',
    homeTooltip: 'Startseite',
    quickTopics: [
      { label: 'Quantencomputer', wikiTitle: 'Quantum computing' },
      { label: 'Stoizismus', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'Kognitive Verzerrung', wikiTitle: 'Cognitive bias' },
      { label: 'Stadtplanung', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'Verteiltes Lernen (Spaced Repetition)',
        category: 'Kognitionswissenschaft',
        summary: 'Wie gezielte Wiederholungsintervalle das Langzeitgedächtnis stärken.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'Zettelkasten-Methode',
        category: 'Wissensmanagement',
        summary: 'Das vernetzte Notizsystem zur Entwicklung eigener Forschungsgedanken.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'Attention Restoration Theory',
        category: 'Psychologie',
        summary: 'Warum natürliche Umgebungen die geistige Ermüdung abbauen und Fokus erneuern.'
      },
      {
        wikiTitle: 'Printing press',
        title: 'Geschichte des Buchdrucks',
        category: 'Geschichte',
        summary: 'Wie der bewegliche Letterndruck Wissenschaft, Bildung und Debatten veränderte.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'Flow-Zustand',
        category: 'Psychologie',
        summary: 'Die Grundlagen tiefer, ungestörter Konzentration bei kreativer Arbeit.'
      }
    ]
  },
  it: {
    heading: 'Cosa stai cercando oggi?',
    searchPlaceholder: 'Cerca su Wikipedia, studi o archivi…',
    searchAction: 'Cerca',
    quickTopicsLabel: 'Esplora',
    featuredTitle: 'Articoli in evidenza',
    homeTooltip: 'Home del browser',
    quickTopics: [
      { label: 'Calcolo quantistico', wikiTitle: 'Quantum computing' },
      { label: 'Stoicismo', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'Bias cognitivo', wikiTitle: 'Cognitive bias' },
      { label: 'Urbanistica', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'Ripetizione dilazionata',
        category: 'Scienze cognitive',
        summary: 'Come gli intervalli di ripasso rafforzano la memoria a lungo termine.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'Metodo Zettelkasten',
        category: 'Gestione della conoscenza',
        summary: 'Il sistema di schede collegate per costruire un archivio vivo di idee.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'Teoria del ripristino dell’attenzione',
        category: 'Psicologia',
        summary: 'Perché gli ambienti naturali rigenerano la concentrazione mentale.'
      },
      {
        wikiTitle: 'Printing press',
        title: 'Storia della stampa',
        category: 'Storia',
        summary: 'Come i caratteri mobili rivoluzionarono la scienza e la cultura moderna.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'Stato di flusso',
        category: 'Psicologia',
        summary: 'La dinamica della concentrazione profonda nel lavoro creativo e di studio.'
      }
    ]
  },
  pt: {
    heading: 'O que você está pesquisando?',
    searchPlaceholder: 'Pesquisar na Wikipédia, artigos ou arquivos…',
    searchAction: 'Pesquisar',
    quickTopicsLabel: 'Tente explorar',
    featuredTitle: 'Artigos em destaque',
    homeTooltip: 'Início do navegador',
    quickTopics: [
      { label: 'Computação quântica', wikiTitle: 'Quantum computing' },
      { label: 'Estoicismo', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'Viés cognitivo', wikiTitle: 'Cognitive bias' },
      { label: 'Planejamento urbano', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'Repetição espaçada',
        category: 'Ciência cognitiva',
        summary: 'Como intervalos crescentes de revisão fortalecem a memória de longo prazo.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'Método Zettelkasten',
        category: 'Gestão do conhecimento',
        summary: 'O método de fichas conectadas para interligar notas permanentes de pesquisa.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'Teoria da restauração da atenção',
        category: 'Psicologia',
        summary: 'Como ambientes naturais restauram o foco e aliviam a fadiga mental.'
      },
      {
        wikiTitle: 'Printing press',
        title: 'História da prensa móvel',
        category: 'História',
        summary: 'Como os tipos móveis transformaram a ciência, a alfabetização e o conhecimento.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'Estado de fluxo',
        category: 'Psicologia',
        summary: 'Os mecanismos da imersão profunda durante o trabalho criativo e analítico.'
      }
    ]
  },
  ja: {
    heading: '今日は何を調べますか？',
    searchPlaceholder: 'Wikipedia・論文・アーカイブを検索…',
    searchAction: '検索',
    quickTopicsLabel: 'おすすめのキーワード',
    featuredTitle: '注目の記事',
    homeTooltip: 'ホーム',
    quickTopics: [
      { label: '量子コンピュータ', wikiTitle: 'Quantum computing' },
      { label: 'ストア派', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: '認知バイアス', wikiTitle: 'Cognitive bias' },
      { label: '都市計画', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: '間隔反復学習',
        category: '認知科学',
        summary: '復習の間隔を段階的に広げることで長期記憶を定着させる学習法。'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'ツェッテルカステン',
        category: '知識管理',
        summary: 'メモ同士を相互リンクして独自の知見を育てる研究ノート術。'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: '注意回復理論',
        category: '心理学',
        summary: '自然環境が思考疲労を和らげ、集中力を回復させる仕組み。'
      },
      {
        wikiTitle: 'Printing press',
        title: '活版印刷の歴史',
        category: '歴史',
        summary: '活版印刷が科学の発展と知識の普及にもたらした転換点。'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'フロー状態',
        category: '心理学',
        summary: '創造的・分析的な作業で深い没入が生まれる心理的メカニズム。'
      }
    ]
  },
  ko: {
    heading: '무엇을 조사하고 계신가요?',
    searchPlaceholder: '위키백과, 학술 논문, 아카이브 검색…',
    searchAction: '검색',
    quickTopicsLabel: '추천 주제',
    featuredTitle: '추천 아티클',
    homeTooltip: '브라우저 홈',
    quickTopics: [
      { label: '양자 컴퓨팅', wikiTitle: 'Quantum computing' },
      { label: '스토아 철학', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: '인지 편향', wikiTitle: 'Cognitive bias' },
      { label: '도시 계획', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: '간격 반복 학습',
        category: '인지과학',
        summary: '복습 간격을 점차 늘려 장기 기억을 강화하는 학습 원리.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: '제텔카스텐',
        category: '지식 관리',
        summary: '영구 메모를 서로 연결해 연구 아이디어를 발전시키는 노트 방식.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: '주의 회복 이론',
        category: '심리학',
        summary: '자연 환경이 정신적 피로를 풀고 집중력을 되찾게 하는 이유.'
      },
      {
        wikiTitle: 'Printing press',
        title: '인쇄기의 역사',
        category: '역사',
        summary: '활판 인쇄가 과학 출판과 현대 지식 사회를 어떻게 바꾸었는가.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: '몰입 (플로우)',
        category: '심리학',
        summary: '창의적 문제 해결 과정에서 깊은 집중이 형성되는 구조.'
      }
    ]
  },
  zh: {
    heading: '今天想研究什么？',
    searchPlaceholder: '搜索维基百科、学术论文或档案馆…',
    searchAction: '搜索',
    quickTopicsLabel: '探索主题',
    featuredTitle: '精选文章',
    homeTooltip: '浏览器主页',
    quickTopics: [
      { label: '量子计算', wikiTitle: 'Quantum computing' },
      { label: '斯多葛主义', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: '认知偏差', wikiTitle: 'Cognitive bias' },
      { label: '城市规划', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: '间隔重复',
        category: '认知科学',
        summary: '如何通过逐步拉长复习间隔来强化长期记忆并减少遗忘。'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: '卡片盒笔记法 (Zettelkasten)',
        category: '知识管理',
        summary: '通过建立永久笔记之间的关联来激发研究洞察的经典方法。'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: '注意力恢复理论',
        category: '心理学',
        summary: '为什么自然环境能够缓解脑力疲劳并恢复深度专注。'
      },
      {
        wikiTitle: 'Printing press',
        title: '印刷术的历史',
        category: '历史',
        summary: '活字印刷如何加速科学传播、识字率提升与现代学术发展。'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: '心流状态',
        category: '心理学',
        summary: '深度创作与思考中进入完全沉浸状态的心理机制。'
      }
    ]
  },
  ar: {
    heading: 'عمّ تبحث اليوم؟',
    searchPlaceholder: 'ابحث في ويكيبيديا أو الأوراق البحثية أو الأرشيف…',
    searchAction: 'بحث',
    quickTopicsLabel: 'مواضيع مقترحة',
    featuredTitle: 'مقالات مختارة',
    homeTooltip: 'الصفحة الرئيسية',
    quickTopics: [
      { label: 'الحوسبة الكمومية', wikiTitle: 'Quantum computing' },
      { label: 'الرواقية', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'الانحياز المعرفي', wikiTitle: 'Cognitive bias' },
      { label: 'التخطيط العمراني', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'التكرار المتباعد',
        category: 'العلوم المعرفية',
        summary: 'كيف تعزّز فترات المراجعة المتباعدة الذاكرة طويلة المدى.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'نظام زيتلكاستن',
        category: 'إدارة المعرفة',
        summary: 'طريقة البطاقات المترابطة لربط الملاحظات البحثية وبناء الأفكار.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'نظرية استعادة الانتباه',
        category: 'علم النفس',
        summary: 'لماذا تساعد البيئات الطبيعية على تجديد التركيز وتخفيف الإجهاد الذهني.'
      },
      {
        wikiTitle: 'Printing press',
        title: 'تاريخ المطبعة',
        category: 'التاريخ',
        summary: 'كيف غيّرت الطباعة بالحروف المتحركة مسار العلم ونشر المعرفة.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'حالة التدفق الذهني',
        category: 'علم النفس',
        summary: 'آلية الاندماج العميق أثناء التفكير الإبداعي والتحليلي.'
      }
    ]
  },
  ru: {
    heading: 'Что вы исследуете сегодня?',
    searchPlaceholder: 'Поиск в Википедии, статьях и архивах…',
    searchAction: 'Найти',
    quickTopicsLabel: 'Попробуйте найти',
    featuredTitle: 'Избранные статьи',
    homeTooltip: 'Главная страница',
    quickTopics: [
      { label: 'Квантовые вычисления', wikiTitle: 'Quantum computing' },
      { label: 'Стоицизм', wikiTitle: 'Stoicism' },
      { label: 'CRISPR', wikiTitle: 'CRISPR' },
      { label: 'Когнитивные искажения', wikiTitle: 'Cognitive bias' },
      { label: 'Градостроительство', wikiTitle: 'Urban planning' }
    ],
    featured: [
      {
        wikiTitle: 'Spaced repetition',
        title: 'Интервальные повторения',
        category: 'Когнитивная наука',
        summary: 'Как продуманные интервалы повторения укрепляют долговременную память.'
      },
      {
        wikiTitle: 'Zettelkasten',
        title: 'Метод Цеттелькастен',
        category: 'Управление знаниями',
        summary: 'Система связанных карточек для построения личной базы исследований.'
      },
      {
        wikiTitle: 'Attention restoration theory',
        title: 'Теория восстановления внимания',
        category: 'Психология',
        summary: 'Почему природная среда снижает умственную усталость и возвращает фокус.'
      },
      {
        wikiTitle: 'Printing press',
        title: 'История печатного станка',
        category: 'История',
        summary: 'Как книгопечатание ускорило развитие науки, грамотности и образования.'
      },
      {
        wikiTitle: 'Flow (psychology)',
        title: 'Состояние потока',
        category: 'Психология',
        summary: 'Механизмы глубокой вовлечённости в творческую и аналитическую работу.'
      }
    ]
  }
};

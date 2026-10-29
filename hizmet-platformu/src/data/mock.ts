import type { Category, Conversation, Provider, Quote, Service, ServiceRequest } from './types';

export const categories: Category[] = [
  { id: 'temizlik', name: 'Temizlik', icon: 'sparkles-outline', color: '#4FA3F7' },
  { id: 'tadilat', name: 'Tadilat', icon: 'hammer-outline', color: '#FF8A3D' },
  { id: 'nakliyat', name: 'Nakliyat', icon: 'cube-outline', color: '#8E6CEF' },
  { id: 'tamir', name: 'Tamir', icon: 'construct-outline', color: '#E5574F' },
  { id: 'ozel-ders', name: 'Özel Ders', icon: 'school-outline', color: '#1E9E6A' },
  { id: 'saglik', name: 'Sağlık & Güzellik', icon: 'heart-outline', color: '#EC5D9B' },
  { id: 'organizasyon', name: 'Organizasyon', icon: 'balloon-outline', color: '#F5B301' },
  { id: 'evcil', name: 'Evcil Hayvan', icon: 'paw-outline', color: '#3BB2B8' },
];

const homeSize = { id: 'size', label: 'Evin büyüklüğü nedir?', options: ['1+0', '1+1', '2+1', '3+1', '4+1 ve üzeri'] };
const frequency = { id: 'frequency', label: 'Ne sıklıkla hizmet istiyorsun?', options: ['Tek seferlik', 'Haftada bir', 'İki haftada bir', 'Ayda bir'] };

export const services: Service[] = [
  {
    id: 'ev-temizligi', categoryId: 'temizlik', name: 'Ev Temizliği',
    description: 'Deneyimli temizlik uzmanlarıyla evin baştan sona temizlensin.',
    avgPrice: [1200, 2500], providerCount: 1840, questions: [homeSize, frequency],
  },
  {
    id: 'ofis-temizligi', categoryId: 'temizlik', name: 'Ofis Temizliği',
    description: 'Ofisin için düzenli ve profesyonel temizlik.',
    avgPrice: [2000, 5000], providerCount: 620,
    questions: [{ id: 'area', label: 'Ofis kaç metrekare?', options: ['0-50 m²', '50-100 m²', '100-250 m²', '250 m² üzeri'] }, frequency],
  },
  {
    id: 'koltuk-yikama', categoryId: 'temizlik', name: 'Koltuk Yıkama',
    description: 'Yerinde makineli koltuk ve yatak yıkama.',
    avgPrice: [800, 1800], providerCount: 410,
    questions: [{ id: 'seats', label: 'Kaç kişilik koltuk takımı?', options: ['3 kişilik', '3+3', '3+3+1', '3+3+1+1'] }],
  },
  {
    id: 'boya-badana', categoryId: 'tadilat', name: 'Boya Badana',
    description: 'İç ve dış cephe boya badana işlerin için usta bul.',
    avgPrice: [6000, 18000], providerCount: 950,
    questions: [homeSize, { id: 'ceiling', label: 'Tavanlar da boyanacak mı?', options: ['Evet', 'Hayır'] }],
  },
  {
    id: 'mutfak-tadilati', categoryId: 'tadilat', name: 'Mutfak Tadilatı',
    description: 'Dolap, tezgah ve komple mutfak yenileme.',
    avgPrice: [25000, 90000], providerCount: 310,
    questions: [{ id: 'scope', label: 'Hangi işler yapılacak?', options: ['Komple yenileme', 'Sadece dolap', 'Sadece tezgah', 'Fayans / seramik'] }],
  },
  {
    id: 'evden-eve', categoryId: 'nakliyat', name: 'Evden Eve Nakliyat',
    description: 'Sigortalı, asansörlü ve paketlemeli taşımacılık.',
    avgPrice: [8000, 25000], providerCount: 720,
    questions: [homeSize, { id: 'distance', label: 'Taşınma nereye?', options: ['Aynı ilçe', 'Aynı şehir', 'Şehirlerarası'] }],
  },
  {
    id: 'parca-esya', categoryId: 'nakliyat', name: 'Parça Eşya Taşıma',
    description: 'Tek eşya veya küçük yükler için hızlı taşıma.',
    avgPrice: [1000, 3000], providerCount: 380,
    questions: [{ id: 'items', label: 'Kaç parça eşya?', options: ['1-3', '4-10', '10 üzeri'] }],
  },
  {
    id: 'kombi-bakim', categoryId: 'tamir', name: 'Kombi Bakımı',
    description: 'Kombi bakım, temizlik ve arıza onarımı.',
    avgPrice: [900, 1800], providerCount: 540,
    questions: [{ id: 'issue', label: 'Ne tür bir işlem gerekiyor?', options: ['Yıllık bakım', 'Arıza', 'Montaj'] }],
  },
  {
    id: 'elektrikci', categoryId: 'tamir', name: 'Elektrikçi',
    description: 'Priz, aydınlatma, sigorta ve tesisat işleri.',
    avgPrice: [600, 2500], providerCount: 870,
    questions: [{ id: 'issue', label: 'Hangi iş yapılacak?', options: ['Arıza tespiti', 'Avize / aydınlatma montajı', 'Priz / anahtar', 'Komple tesisat'] }],
  },
  {
    id: 'matematik', categoryId: 'ozel-ders', name: 'Matematik Özel Ders',
    description: 'İlkokuldan üniversiteye birebir matematik dersi.',
    avgPrice: [500, 1200], providerCount: 1320,
    questions: [{ id: 'level', label: 'Öğrencinin seviyesi?', options: ['İlkokul', 'Ortaokul', 'Lise', 'Üniversite'] }, { id: 'mode', label: 'Ders nasıl olsun?', options: ['Yüz yüze', 'Online'] }],
  },
  {
    id: 'ingilizce', categoryId: 'ozel-ders', name: 'İngilizce Özel Ders',
    description: 'Konuşma, sınav hazırlığı ve genel İngilizce.',
    avgPrice: [600, 1500], providerCount: 990,
    questions: [{ id: 'goal', label: 'Amacın ne?', options: ['Konuşma', 'IELTS / TOEFL', 'Okul dersleri', 'İş İngilizcesi'] }, { id: 'mode', label: 'Ders nasıl olsun?', options: ['Yüz yüze', 'Online'] }],
  },
  {
    id: 'kuafor', categoryId: 'saglik', name: 'Evde Kuaför',
    description: 'Saç kesimi, boya ve bakım hizmeti evine gelsin.',
    avgPrice: [700, 2000], providerCount: 260,
    questions: [{ id: 'type', label: 'Hangi hizmet?', options: ['Saç kesimi', 'Boya', 'Fön / topuz', 'Gelin saçı'] }],
  },
  {
    id: 'dugun-fotografcisi', categoryId: 'organizasyon', name: 'Düğün Fotoğrafçısı',
    description: 'Düğün, nişan ve dış çekim için profesyonel fotoğrafçı.',
    avgPrice: [10000, 35000], providerCount: 450,
    questions: [{ id: 'event', label: 'Etkinlik türü?', options: ['Düğün', 'Nişan', 'Dış çekim', 'Söz / kına'] }],
  },
  {
    id: 'kopek-egitimi', categoryId: 'evcil', name: 'Köpek Eğitimi',
    description: 'Temel itaat ve davranış eğitimi.',
    avgPrice: [1500, 6000], providerCount: 140,
    questions: [{ id: 'age', label: 'Köpeğin yaşı?', options: ['0-6 ay', '6-12 ay', '1-3 yaş', '3 yaş üzeri'] }],
  },
];

export const popularServiceIds = ['ev-temizligi', 'evden-eve', 'boya-badana', 'kombi-bakim', 'matematik', 'koltuk-yikama'];

export const providers: Provider[] = [
  {
    id: 'p1', name: 'Ayşe Yılmaz', title: 'Temizlik Uzmanı', city: 'İstanbul', rating: 4.9, completedJobs: 312,
    memberSince: '2019', verified: true, responseTime: '15 dk içinde yanıt verir',
    about: '8 yıldır ev ve ofis temizliği yapıyorum. Kendi malzemelerimi getiriyorum, detaylara önem veririm.',
    serviceIds: ['ev-temizligi', 'ofis-temizligi', 'koltuk-yikama'],
    reviews: [
      { id: 'r1', author: 'Elif K.', rating: 5, comment: 'Çok titiz ve güler yüzlü, ev pırıl pırıl oldu.', date: '2026-10-12', serviceName: 'Ev Temizliği' },
      { id: 'r2', author: 'Murat D.', rating: 5, comment: 'Zamanında geldi, işini eksiksiz yaptı.', date: '2026-09-28', serviceName: 'Ev Temizliği' },
      { id: 'r3', author: 'Selin A.', rating: 4, comment: 'Gayet memnun kaldım, tekrar çağıracağım.', date: '2026-09-02', serviceName: 'Koltuk Yıkama' },
    ],
  },
  {
    id: 'p2', name: 'Pırıl Temizlik', title: 'Temizlik Firması', city: 'İstanbul', rating: 4.7, completedJobs: 1204,
    memberSince: '2016', verified: true, responseTime: '1 saat içinde yanıt verir',
    about: '20 kişilik ekibimizle ev, ofis ve inşaat sonrası temizlik hizmeti veriyoruz.',
    serviceIds: ['ev-temizligi', 'ofis-temizligi', 'koltuk-yikama'],
    reviews: [
      { id: 'r4', author: 'Burak T.', rating: 5, comment: 'Ofisimizi düzenli temizliyorlar, çok memnunuz.', date: '2026-10-20', serviceName: 'Ofis Temizliği' },
      { id: 'r5', author: 'Zeynep Ö.', rating: 4, comment: 'Ekip kalabalık geldi, iş hızlı bitti.', date: '2026-08-15', serviceName: 'Ev Temizliği' },
    ],
  },
  {
    id: 'p3', name: 'Mehmet Usta', title: 'Boya & Tadilat Ustası', city: 'İstanbul', rating: 4.8, completedJobs: 486,
    memberSince: '2017', verified: true, responseTime: '30 dk içinde yanıt verir',
    about: '25 yıllık tecrübe. Boya, alçı, fayans ve komple tadilat işleri. Temiz ve zamanında teslim.',
    serviceIds: ['boya-badana', 'mutfak-tadilati'],
    reviews: [
      { id: 'r6', author: 'Can Y.', rating: 5, comment: 'Söylediği günde bitirdi, hiç toz bırakmadı.', date: '2026-10-05', serviceName: 'Boya Badana' },
      { id: 'r7', author: 'Deniz S.', rating: 5, comment: 'Mutfağımız yepyeni oldu, işçilik çok iyi.', date: '2026-07-19', serviceName: 'Mutfak Tadilatı' },
    ],
  },
  {
    id: 'p4', name: 'Hızlı Nakliyat', title: 'Nakliyat Firması', city: 'İstanbul', rating: 4.6, completedJobs: 2150,
    memberSince: '2014', verified: true, responseTime: '20 dk içinde yanıt verir',
    about: 'Asansörlü, sigortalı ve paketlemeli evden eve nakliyat. Şehir içi ve şehirlerarası.',
    serviceIds: ['evden-eve', 'parca-esya'],
    reviews: [
      { id: 'r8', author: 'Hakan B.', rating: 5, comment: 'Tek bir çizik bile yok, çok profesyoneller.', date: '2026-10-01', serviceName: 'Evden Eve Nakliyat' },
      { id: 'r9', author: 'Gizem E.', rating: 4, comment: 'Biraz geç geldiler ama iş çok düzgündü.', date: '2026-09-11', serviceName: 'Evden Eve Nakliyat' },
    ],
  },
  {
    id: 'p5', name: 'Ali Kaya', title: 'Elektrik & Kombi Teknisyeni', city: 'İstanbul', rating: 4.9, completedJobs: 640,
    memberSince: '2018', verified: false, responseTime: '10 dk içinde yanıt verir',
    about: 'Yetkili servis tecrübesiyle kombi bakımı ve her türlü elektrik işi.',
    serviceIds: ['kombi-bakim', 'elektrikci'],
    reviews: [
      { id: 'r10', author: 'Ece M.', rating: 5, comment: 'Arızayı hemen buldu, fiyatı da makuldü.', date: '2026-10-22', serviceName: 'Kombi Bakımı' },
    ],
  },
  {
    id: 'p6', name: 'Zehra Hoca', title: 'Matematik Öğretmeni', city: 'İstanbul', rating: 5.0, completedJobs: 210,
    memberSince: '2020', verified: true, responseTime: '1 saat içinde yanıt verir',
    about: 'Boğaziçi Matematik mezunu. LGS ve YKS hazırlık konusunda deneyimliyim.',
    serviceIds: ['matematik'],
    reviews: [
      { id: 'r11', author: 'Oya T.', rating: 5, comment: 'Kızımın notları ilk dönemde çok yükseldi.', date: '2026-10-18', serviceName: 'Matematik Özel Ders' },
    ],
  },
  {
    id: 'p7', name: 'Emre Demir', title: 'İngilizce Eğitmeni', city: 'İstanbul', rating: 4.8, completedJobs: 175,
    memberSince: '2021', verified: true, responseTime: '2 saat içinde yanıt verir',
    about: 'CELTA sertifikalı, 6 yıl yurt dışı deneyimi. Konuşma odaklı dersler.',
    serviceIds: ['ingilizce'],
    reviews: [
      { id: 'r12', author: 'Kerem A.', rating: 5, comment: 'IELTS sınavında hedeflediğim puanı aldım.', date: '2026-09-25', serviceName: 'İngilizce Özel Ders' },
    ],
  },
  {
    id: 'p8', name: 'Kare Fotoğraf', title: 'Fotoğraf Stüdyosu', city: 'İstanbul', rating: 4.7, completedJobs: 390,
    memberSince: '2015', verified: true, responseTime: '3 saat içinde yanıt verir',
    about: 'Düğün, nişan ve dış çekimlerde 10 yıllık deneyim. Albüm ve klip dahil paketler.',
    serviceIds: ['dugun-fotografcisi'],
    reviews: [
      { id: 'r13', author: 'Seda & Onur', rating: 5, comment: 'Fotoğraflar harika, herkes çok beğendi.', date: '2026-09-07', serviceName: 'Düğün Fotoğrafçısı' },
    ],
  },
];

/** The signed-in provider when the app is switched to "Hizmet Veren" mode. */
export const currentProviderId = 'p1';

export const initialRequests: ServiceRequest[] = [
  {
    id: 'req1', serviceId: 'ev-temizligi', customerName: 'Sen',
    answers: { size: '2+1', frequency: 'Tek seferlik' }, note: 'Balkon da temizlenmeli.',
    city: 'İstanbul', district: 'Kadıköy', date: '2026-11-03', createdAt: '2026-10-27T10:00:00Z', status: 'open',
  },
  {
    id: 'req2', serviceId: 'kombi-bakim', customerName: 'Sen',
    answers: { issue: 'Yıllık bakım' }, note: '',
    city: 'İstanbul', district: 'Kadıköy', date: '2026-10-15', createdAt: '2026-10-10T08:30:00Z',
    status: 'completed', hiredQuoteId: 'q4',
  },
  {
    id: 'req3', serviceId: 'koltuk-yikama', customerName: 'Burcu S.',
    answers: { seats: '3+3+1' }, note: 'Kedi tüyü var, ekstra özen lütfen.',
    city: 'İstanbul', district: 'Beşiktaş', date: '2026-11-05', createdAt: '2026-10-28T14:00:00Z', status: 'open',
  },
  {
    id: 'req4', serviceId: 'ofis-temizligi', customerName: 'Tekno Yazılım',
    answers: { area: '100-250 m²', frequency: 'Haftada bir' }, note: 'Mesai sonrası 18:30 itibarıyla.',
    city: 'İstanbul', district: 'Şişli', date: '2026-11-01', createdAt: '2026-10-28T09:15:00Z', status: 'open',
  },
];

export const initialQuotes: Quote[] = [
  { id: 'q1', requestId: 'req1', providerId: 'p1', price: 1600, message: 'Merhaba, kendi malzemelerimle gelip yaklaşık 5 saatte tamamlarım.', createdAt: '2026-10-27T11:00:00Z' },
  { id: 'q2', requestId: 'req1', providerId: 'p2', price: 1450, message: '2 kişilik ekiple 3 saatte bitiriyoruz, balkon dahil.', createdAt: '2026-10-27T12:20:00Z' },
  { id: 'q4', requestId: 'req2', providerId: 'p5', price: 1100, message: 'Bakım + filtre temizliği dahil.', createdAt: '2026-10-10T09:00:00Z' },
];

export const initialConversations: Conversation[] = [
  {
    id: 'c1', providerId: 'p1', requestId: 'req1',
    messages: [
      { id: 'm1', fromMe: false, text: 'Merhaba! Talebinizi gördüm, teklifimi ilettim.', createdAt: '2026-10-27T11:00:00Z' },
      { id: 'm2', fromMe: true, text: 'Teşekkürler, cam silme de dahil mi?', createdAt: '2026-10-27T11:05:00Z' },
      { id: 'm3', fromMe: false, text: 'Evet, iç camlar dahil 👍', createdAt: '2026-10-27T11:07:00Z' },
    ],
  },
  {
    id: 'c2', providerId: 'p5', requestId: 'req2',
    messages: [
      { id: 'm4', fromMe: false, text: 'Kombiniz bakımı tamamlandı, iyi günlerde kullanın.', createdAt: '2026-10-15T15:00:00Z' },
    ],
  },
];

export const getService = (id: string) => services.find((s) => s.id === id);
export const getCategory = (id: string) => categories.find((c) => c.id === id);
export const getProvider = (id: string) => providers.find((p) => p.id === id);

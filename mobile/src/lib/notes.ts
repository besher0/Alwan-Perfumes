import { ImageSourcePropType } from 'react-native';

export const NOTE_IMAGES: Record<string,ImageSourcePropType>={
  rose:require('../assets/notes/rose.jpg'),
  vanilla:require('../assets/notes/vanilla.jpg'),
  oud:require('../assets/notes/oud.jpg'),
  musk:require('../assets/notes/musk.jpg'),
  citrus:require('../assets/notes/citrus.jpg'),
  wood:require('../assets/notes/wood.jpg'),
  amber:require('../assets/notes/amber.jpg'),
  jasmine:require('../assets/notes/jasmine.jpg'),
  lavender:require('../assets/notes/lavender.jpg'),
  'white-flowers':require('../assets/notes/jasmine.jpg'),
  leather:require('../assets/notes/oud.jpg'),
  bergamot:require('../assets/notes/citrus.jpg'),
  patchouli:require('../assets/notes/wood.jpg'),
  saffron:require('../assets/notes/amber.jpg'),
  cardamom:require('../assets/notes/oud.jpg'),
  pear:require('../assets/notes/citrus.jpg'),
  tonka:require('../assets/notes/vanilla.jpg'),
  sandalwood:require('../assets/notes/wood.jpg'),
  caramel:require('../assets/notes/amber.jpg'),
  coconut:require('../assets/notes/vanilla.jpg'),
};



export const FALLBACK_NOTES=[
  {id:'wood',nameAr:'الأخشاب',sortOrder:0},
  {id:'citrus',nameAr:'الحمضيات',sortOrder:1},
  {id:'musk',nameAr:'المسك',sortOrder:2},
  {id:'oud',nameAr:'العود',sortOrder:3},
  {id:'vanilla',nameAr:'الفانيلا',sortOrder:4},
  {id:'jasmine',nameAr:'الياسمين',sortOrder:5},
  {id:'lavender',nameAr:'الخزامى',sortOrder:6},
  {id:'white-flowers',nameAr:'الزهور البيضاء',sortOrder:7},
  {id:'amber',nameAr:'العنبر',sortOrder:8},
  {id:'leather',nameAr:'الجلود',sortOrder:9},
  {id:'bergamot',nameAr:'البرغموت',sortOrder:10},
  {id:'patchouli',nameAr:'الباتشولي',sortOrder:11},
  {id:'saffron',nameAr:'الزعفران',sortOrder:12},
  {id:'cardamom',nameAr:'الهال',sortOrder:13},
  {id:'pear',nameAr:'الكمثرى',sortOrder:14},
  {id:'tonka',nameAr:'التونكا',sortOrder:15},
  {id:'sandalwood',nameAr:'الصندل',sortOrder:16},
  {id:'caramel',nameAr:'الكراميل',sortOrder:17},
  {id:'coconut',nameAr:'جوز الهند',sortOrder:18},
  {id:'rose',nameAr:'ورد',sortOrder:19},
  {id:'frankincense',nameAr:'اللبان',sortOrder:20},
  {id:'incense',nameAr:'البخور',sortOrder:21},
  {id:'vetiver',nameAr:'نجيل الهند',sortOrder:22},
  {id:'tobacco',nameAr:'التبغ',sortOrder:23},
  {id:'green-apple',nameAr:'التفاح الأخضر',sortOrder:24},
  {id:'cinnamon',nameAr:'القرفة',sortOrder:25},
  {id:'spices',nameAr:'رائحة التوابل',sortOrder:26},
  {id:'moss',nameAr:'رائحة الطحالب',sortOrder:27},
  {id:'cashmere',nameAr:'الكشمير',sortOrder:28},
  {id:'orange',nameAr:'البرتقال',sortOrder:29},
  {id:'white-musk',nameAr:'المسك الأبيض',sortOrder:30},
  {id:'cedarwood',nameAr:'خشب الأرز',sortOrder:31},
  {id:'aquatic',nameAr:'رائحة الماء',sortOrder:32},
  {id:'bitter-almond',nameAr:'اللوز المر',sortOrder:33},
  {id:'cherry',nameAr:'الكرز',sortOrder:34},
  {id:'coffee',nameAr:'القهوة',sortOrder:35},
  {id:'black-tea',nameAr:'الشاي الأسود',sortOrder:36},
  {id:'sage',nameAr:'المريمية',sortOrder:37},
  {id:'fruity',nameAr:'الفاكهية',sortOrder:38},
];
export const noteLabel=(id:string)=>FALLBACK_NOTES.find(n=>n.id===id)?.nameAr||id;
export function today(){const now=new Date();return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;}
export function arDate(date:string){
  if(!date)return '—';
  const parsed=new Date(/^\d{4}-\d{2}-\d{2}$/.test(date)?`${date}T12:00:00Z`:date);
  return Number.isNaN(parsed.getTime())?'—':parsed.toLocaleDateString('ar-SY',{day:'numeric',month:'long',year:'numeric'});
}

// The openings the app shows, in this order. To add one, write openings/<id>.js and add its id here.
const ids = [
  'italian',
  'ruy-lopez',
  'kings-gambit',
  'queens-gambit',
  'london',
  'sicilian',
  'french',
  'caro-kann',
  'scandinavian',
  'kings-indian',
];
export default await Promise.all(ids.map((id) => import(`./${id}.js`).then((m) => m.default)));

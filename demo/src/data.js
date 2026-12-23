/* Demo data. Every person except Dr. Deepak Kumar (named in the brief) is made up. */
const CATS = [
  { id: 'doc', en: 'Doctors', hi: 'चिकित्सक', c: '#ffd76a', enD: 'OPD, emergency, dental and AYUSH', hiD: 'ओपीडी, इमरजेंसी, दंत और आयुष' },
  { id: 'nur', en: 'Nursing', hi: 'नर्सिंग', c: '#f7b9cb', enD: 'GNM staff in the ward and labour room', hiD: 'वार्ड और प्रसव कक्ष के जीएनएम' },
  { id: 'anm', en: 'ANM and field', hi: 'एएनएम और क्षेत्र', c: '#bfe0c4', enD: 'Vaccination, sub-centres, village visits', hiD: 'टीकाकरण, उपकेंद्र, गाँव भ्रमण' },
  { id: 'tec', en: 'Pharmacy, lab and X-ray', hi: 'दवा, जाँच और एक्स-रे', c: '#bcdcee', enD: 'Medicines, tests, OT and counselling', hiD: 'दवा, जाँच, ओटी और परामर्श' },
  { id: 'bpm', en: 'Block health office', hi: 'प्रखंड स्वास्थ्य इकाई', c: '#d6cdf2', enD: 'Management, accounts, community work', hiD: 'प्रबंधन, लेखा, सामुदायिक कार्य' },
  { id: 'off', en: 'Office', hi: 'कार्यालय', c: '#e5dccb', enD: 'Clerk and data entry', hiD: 'लिपिक और डाटा एंट्री' },
  { id: 'sup', en: 'Sahayak and support', hi: 'सहायक कर्मी', c: '#f8cba4', enD: 'Dresser, sahayak, driver, guard, cleaning', hiD: 'ड्रेसर, सहायक, चालक, गार्ड, सफ़ाई' }
];
const SHIFTS = {
  G: { en: 'General', hi: 'सामान्य', from: '09:00', to: '17:00' },
  M: { en: 'Morning', hi: 'सुबह', from: '08:00', to: '14:00' },
  E: { en: 'Evening', hi: 'शाम', from: '14:00', to: '20:00' },
  N: { en: 'Night', hi: 'रात', from: '20:00', to: '08:00' }
};
/* id | name | हिंदी | post | पद | category | f/m | shift | reports to | role */
const STAFF_RAW = `
dk|Dr. Deepak Kumar|डॉ. दीपक कुमार|Medical Officer In-charge|प्रभारी चिकित्सा पदाधिकारी|doc|-|G||admin
sj|Dr. Shalini Jha|डॉ. शालिनी झा|Medical Officer|चिकित्सा पदाधिकारी|doc|f|M|dk|staff
ia|Dr. Imran Ansari|डॉ. इमरान अंसारी|Medical Officer, Emergency|चिकित्सा पदाधिकारी, इमरजेंसी|doc|m|M|dk|staff
km|Dr. Kavita Mishra|डॉ. कविता मिश्रा|Specialist, Obstetrics|स्त्री रोग विशेषज्ञ|doc|f|G|dk|staff
rp|Dr. Rakesh Paswan|डॉ. राकेश पासवान|Dental Surgeon|दंत चिकित्सक|doc|m|G|dk|staff
nk|Dr. Nafisa Khatoon|डॉ. नफ़ीसा ख़ातून|AYUSH Medical Officer|आयुष चिकित्सा पदाधिकारी|doc|f|G|dk|staff
at|Anita Thakur|अनीता ठाकुर|Senior GNM, Ward In-charge|वरीय जीएनएम, वार्ड प्रभारी|nur|f|M|dk|staff
rk|Rekha Kumari|रेखा कुमारी|GNM, Labour Room|जीएनएम, प्रसव कक्ष|nur|f|M|at|staff
pr|Pooja Raj|पूजा राज|GNM, Ward|जीएनएम, वार्ड|nur|f|M|at|staff
vy|Vikash Yadav|विकास यादव|GNM, Emergency|जीएनएम, इमरजेंसी|nur|m|M|at|staff
ns|Neha Sahni|नेहा सहनी|GNM, Labour Room|जीएनएम, प्रसव कक्ष|nur|f|E|at|staff
sp|Shabnam Parveen|शबनम परवीन|GNM, Ward|जीएनएम, वार्ड|nur|f|E|at|staff
bd|Babita Devi|बबीता देवी|GNM, Newborn Care|जीएनएम, नवजात देखभाल|nur|f|N|at|staff
nj|Nirmala Jha|निर्मला झा|Lady Health Visitor|महिला स्वास्थ्य परिदर्शिका|anm|f|G|dk|staff
sk|Sunita Kumari|सुनीता कुमारी|ANM, Vaccination Room|एएनएम, टीकाकरण कक्ष|anm|f|G|nj|staff
md|Meena Devi|मीना देवी|ANM, Sub-centre|एएनएम, उपकेंद्र|anm|f|G|nj|staff
rn|Ranju Kumari|रंजू कुमारी|ANM, Sub-centre|एएनएम, उपकेंद्र|anm|f|G|nj|staff
sr|Sarita Ram|सरिता राम|ANM, Family Planning|एएनएम, परिवार नियोजन|anm|f|G|nj|staff
ar|Aman Raj|अमन राज|Community Health Officer|सामुदायिक स्वास्थ्य पदाधिकारी|anm|m|G|dk|staff
sg|Sanjay Gupta|संजय गुप्ता|Pharmacist|फार्मासिस्ट|tec|m|M|dk|staff
fa|Farhan Alam|फ़रहान आलम|Lab Technician|लैब टेक्नीशियन|tec|m|M|dk|staff
ps|Priti Sinha|प्रीति सिन्हा|Lab Technician|लैब टेक्नीशियन|tec|f|G|dk|staff
mk|Manish Karn|मनीष कर्ण|X-ray Technician|एक्स-रे टेक्नीशियन|tec|m|G|dk|staff
sb|Suman Bharti|सुमन भारती|OT Assistant|ओटी सहायक|tec|f|G|dk|staff
ad|Archana Das|अर्चना दास|Counsellor|परामर्शी|tec|f|G|dk|staff
am|Amit Ranjan|अमित रंजन|Block Health Manager|प्रखंड स्वास्थ्य प्रबंधक|bpm|m|G|dk|reviewer
rb|Ravi Bhushan Lal|रवि भूषण लाल|Block Accounts Manager|प्रखंड लेखा प्रबंधक|bpm|m|G|am|staff
kb|Kiran Bala|किरण बाला|Block Community Mobiliser|प्रखंड सामुदायिक उत्प्रेरक|bpm|f|G|dk|staff
az|Md. Asif Raza|मो. आसिफ़ रज़ा|Block Monitoring and Evaluation Officer|प्रखंड अनुश्रवण एवं मूल्यांकन पदाधिकारी|bpm|m|G|dk|staff
us|Umesh Sahni|उमेश सहनी|Head Clerk|प्रधान लिपिक|off|m|G|dk|staff
jk|Jyoti Kumari|ज्योति कुमारी|Data Entry Operator|डाटा एंट्री ऑपरेटर|off|f|G|us|staff
rm|Rajesh Mahto|राजेश महतो|Dresser|ड्रेसर|sup|m|M|am|staff
ld|Lalita Devi|ललिता देवी|Sahayak, Ward|सहायक, वार्ड|sup|f|M|am|staff
dr|Dinesh Ram|दिनेश राम|Sahayak, OPD|सहायक, ओपीडी|sup|m|M|am|staff
ms|Munna Sah|मुन्ना साह|Ambulance Driver|एम्बुलेंस चालक|sup|m|G|am|staff
gd|Geeta Devi|गीता देवी|Cleaning Staff|सफ़ाई कर्मी|sup|f|M|am|staff
sh|Shambhu Rai|शंभु राय|Security Guard|सुरक्षा गार्ड|sup|m|N|am|staff`;
const seedStaff = () => STAFF_RAW.trim().split('\n').map((r, i) => {
  const [id, en, hi, pe, ph, cat, g, shift, boss, role] = r.split('|');
  return { id, en, hi, pe, ph, cat, g, shift, boss, role, n: i, phone: '55500001' + String(i + 1).padStart(2, '0'), pass: 'nanpur123', active: true, code: 'NP-' + String(i + 1).padStart(3, '0') };
});
/* Today's marks: id | time | distance m | bearing deg | gps error m | review | flags | note */
const TODAY_RAW = `
dk|08:41|9|70|6|ok
sj|07:52|14|200|7|ok
ia|07:58|22|118|8|ok
km|08:55|31|22|9|pending
nk|08:49|18|310|8|ok
at|07:44|26|160|6|ok
rk|07:50|24|268|7|ok
pr|08:24|33|238|11|ok
vy|07:55|38|96|9|ok
nj|08:51|28|340|8|pending
sr|08:58|41|290|12|pending
md|08:36|4300|60|14|pending|field|Sub-centre
rn|08:20|6100|210|18|pending|field|Village health day
sg|07:57|17|14|7|ok
fa|07:49|35|325|10|ok
ps|08:57|61|135|24|pending|edge
mk|08:53|44|48|9|pending|repeat
sb|08:46|12|250|6|ok
am|08:38|20|290|7|ok
kb|08:59|37|185|10|pending
az|08:56|29|60|8|pending
us|08:44|15|130|6|ok
jk|08:52|24|215|9|pending|face
rm|07:56|40|155|11|ok
ld|07:47|43|230|10|ok
dr|08:02|36|74|8|ok
ms|08:54|46|262|13|pending|latesent
gd|07:41|30|5|9|ok`;
const PLACES = [
  ['Sub-centre', 'उपकेंद्र'], ['Village health day', 'ग्राम स्वास्थ्य दिवस'], ['Vaccination round', 'टीकाकरण अभियान'],
  ['Home visit', 'गृह भ्रमण'], ['Meeting at block or district', 'प्रखंड या ज़िला बैठक'], ['Ambulance duty', 'एम्बुलेंस ड्यूटी']
];
const FLAGS = {
  edge: ['Just outside, weak GPS', 'घेरे से थोड़ा बाहर, GPS कमज़ोर', 'Reported 61 m away, but the GPS error is 24 m. The person may well be inside.', 'दूरी 61 मी दिखी, पर GPS में 24 मी तक की चूक संभव है। व्यक्ति अंदर भी हो सकता है।'],
  repeat: ['Same photo as an earlier day', 'पुराने दिन जैसी ही फ़ोटो', 'This image is identical to one sent four days ago.', 'यह फ़ोटो चार दिन पहले भेजी गई फ़ोटो से बिल्कुल मिलती है।'],
  field: ['Field duty', 'क्षेत्र ड्यूटी', 'Marked away from the CHC. Check the place against today’s duty plan.', 'सीएचसी से बाहर से हाज़िरी। आज की ड्यूटी योजना से स्थान मिलाएँ।'],
  latesent: ['Sent late, no network', 'नेटवर्क न होने से देर से भेजी', 'Taken on time and saved on the phone. Sent when the network came back.', 'समय पर ली गई और फ़ोन में सुरक्षित रही। नेटवर्क आने पर भेजी गई।']
};
/* st: status → label, short register letter, colour, symbol */
const ST = {
  P: ['Present', 'उपस्थित', 'P', 'उ', '#1c7a4a', '✓'], L: ['Late', 'देर से', 'L', 'दे', '#b86a00', '◔'],
  F: ['Field duty', 'क्षेत्र ड्यूटी', 'F', 'क्षे', '#2467ad', '⌂'], V: ['On leave', 'छुट्टी पर', 'V', 'छु', '#6f6780', '–'],
  O: ['Weekly off', 'साप्ताहिक अवकाश', 'O', 'सा', '#a59fb0', '·'], A: ['Absent', 'अनुपस्थित', 'A', 'अ', '#bf2743', '✕'],
  N: ['Not marked', 'हाज़िरी नहीं लगी', 'N', 'न', '#bf2743', '!'], D: ['Shift not started', 'शिफ़्ट बाकी', 'D', '–', '#a59fb0', '…']
};

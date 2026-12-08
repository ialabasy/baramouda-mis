/* English / Arabic labels. Field screens (vendor, driver, worker) are fully bilingual. */
window.I18N = {
en: {
  app:"Baramouda MIS", appSub:"Waste-to-value tracking",
  heroTag:"FROM WASTE TO HARVEST", heroTitle:"Baramouda Waste Lifecycle System",
  heroText:"One system that follows organic waste from the vendor's request to pickup, receiving, processing and the final Baramouda product, and turns it into KPIs for management.",
  whoAreYou:"Who is using the system?",
  roleManager:"Manager", roleManagerD:"Dashboard, KPIs, approve requests, reports",
  roleVendor:"Vendor", roleVendorD:"Ask for a waste pickup and follow it",
  roleDriver:"Collection employee", roleDriverD:"See my pickups and collect the waste",
  roleWorker:"Plant staff", roleWorkerD:"Receiving or processing employee",
  pickVendor:"Choose your farm / company", pickDriver:"Choose your name", pickWorker:"Choose your name", pickManager:"Choose your name",
  switchUser:"Switch user", back:"← Back", hello:"Hello",
  flow1:"Vendor request", flow2:"Collection", flow3:"Receiving", flow4:"Processing", flow5:"Product", flow6:"KPIs",
  resetDemo:"Reset demo data", resetQ:"Reset all data back to the original sample data?", resetDone:"Demo data reset",
  // vendor
  vReq:"Request a pickup", vReqD:"Tell us what waste you have", vMine:"My requests", vMineD:"See where your waste is",
  vWhat:"What waste do you have?", vWhatD:"Tap one or more pictures", vSend:"Send request", vSelected:"selected",
  vSent:"Request sent!", vSentD:"Your request number is", vSentD2:"Baramouda will confirm your pickup day and send a driver.",
  vNone:"You have no requests yet.", stSent:"Sent", stSched:"Pickup booked", stCollected:"Collected", stDone:"Received",
  stRejected:"Not accepted", kgReceived:"kg received", driverLbl:"Driver", dateLbl:"Date",
  // driver
  dToday:"My pickups", dTodayD:"Waste I need to collect", dHistory:"My finished pickups", dNone:"No pickups waiting. Good job!",
  dCall:"Call", dPicked:"Collected – taking it to Baramouda", dCant:"Can't collect", dEnterKg:"How many kg did you load?",
  dDeliver:"Delivered to the plant", dWhy:"Why can't you collect?", dSave:"Save", dSaved:"Saved. Thank you!",
  r1:"Waste not separated", r2:"Mixed with plastic or chemicals", r3:"Waste already burned", r4:"Vendor not there", r5:"Too little waste",
  // worker
  wReceive:"Check delivered waste", wReceiveD:"Confirm arrival, weigh and inspect", wBatches:"Batches", wBatchesD:"Start and finish processing",
  wNoneRecv:"No trucks on the way right now.", wBrought:"Brought", wAllGood:"All good", wPart:"Part is bad", wReject:"Reject all",
  wGoodKg:"How many kg are good?", wNewBatch:"Start a new batch", wPickLines:"Choose the waste to put in the batch",
  wStart:"Start batch", wFinish:"Finish batch", wProblem:"Report a problem", wWhatMade:"What did this batch make?",
  wMadeKg:"kg made", wSaveFinish:"Save and finish", wNoReady:"No accepted waste is waiting for a batch.",
  wActive:"Running batches", wInBatch:"kg in batch", wStarted:"Started", wAddStart:"Add waste and start",
  p1:"Too wet", p2:"Temperature too low", p3:"Bad smell / wrong mix", p4:"Machine broken",
  // statuses
  "Requested":"Requested","Scheduled":"Scheduled","Collected":"On the way","Delivered":"Delivered","Rejected - Request":"Rejected (request)","Rejected - On Site":"Rejected (on site)",
  "Pending":"Pending","Accepted":"Accepted","Partially Accepted":"Partly accepted","Rejected":"Rejected",
  "Completed":"Completed","In Progress":"In progress","Issue":"Issue","Planned":"Planned","Dispatched":"Dispatched","In Storage":"In storage",
  kg:"kg"
},
ar: {
  app:"نظام برمودة", appSub:"متابعة المخلفات حتى المنتج",
  heroTag:"من المخلفات إلى الحصاد", heroTitle:"نظام دورة المخلفات - برمودة",
  heroText:"نظام واحد يتابع المخلفات العضوية من طلب المورد حتى الجمع والاستلام والتصنيع والمنتج النهائي، ويحوّلها إلى مؤشرات أداء للإدارة.",
  whoAreYou:"مين بيستخدم النظام؟",
  roleManager:"المدير", roleManagerD:"لوحة المؤشرات والموافقات والتقارير",
  roleVendor:"المورّد", roleVendorD:"اطلب جمع المخلفات وتابع الطلب",
  roleDriver:"موظف الجمع", roleDriverD:"مشاويري وجمع المخلفات",
  roleWorker:"عمال المصنع", roleWorkerD:"موظف استلام أو تصنيع",
  pickVendor:"اختار المزرعة / الشركة", pickDriver:"اختار اسمك", pickWorker:"اختار اسمك", pickManager:"اختار اسمك",
  switchUser:"تغيير المستخدم", back:"→ رجوع", hello:"أهلاً",
  flow1:"طلب المورد", flow2:"الجمع", flow3:"الاستلام", flow4:"التصنيع", flow5:"المنتج", flow6:"المؤشرات",
  resetDemo:"إرجاع البيانات الأصلية", resetQ:"ترجّع كل البيانات للبيانات الأصلية؟", resetDone:"تم إرجاع البيانات",
  vReq:"اطلب جمع مخلفات", vReqD:"قولنا عندك مخلفات إيه", vMine:"طلباتي", vMineD:"اعرف مخلفاتك وصلت فين",
  vWhat:"عندك مخلفات إيه؟", vWhatD:"دوس على صورة أو أكتر", vSend:"ابعت الطلب", vSelected:"مختار",
  vSent:"تم إرسال الطلب!", vSentD:"رقم طلبك", vSentD2:"برمودة هتأكد يوم الجمع وتبعتلك عربية.",
  vNone:"لسه مفيش طلبات.", stSent:"اتبعت", stSched:"اتحدد ميعاد", stCollected:"اتجمع", stDone:"اتستلم",
  stRejected:"مرفوض", kgReceived:"كيلو اتستلم", driverLbl:"السواق", dateLbl:"التاريخ",
  dToday:"مشاويري", dTodayD:"مخلفات لازم أجمعها", dHistory:"مشاوير خلصتها", dNone:"مفيش مشاوير دلوقتي. عاش!",
  dCall:"اتصل", dPicked:"جمعت – رايح بيها على براموده", dCant:"مش قادر أجمع", dEnterKg:"حمّلت كام كيلو؟",
  dDeliver:"وصّلت للمصنع", dWhy:"ليه مش قادر تجمع؟", dSave:"حفظ", dSaved:"اتحفظ. شكراً!",
  r1:"المخلفات مش متفرزة", r2:"فيها بلاستيك أو كيماويات", r3:"المخلفات اتحرقت", r4:"المورد مش موجود", r5:"الكمية قليلة",
  wReceive:"افحص المخلفات اللي وصلت", wReceiveD:"أكّد الوصول، اوزن وافحص", wBatches:"الدفعات", wBatchesD:"ابدأ وخلّص التصنيع",
  wNoneRecv:"مفيش عربيات في الطريق دلوقتي.", wBrought:"وصل", wAllGood:"كله سليم", wPart:"جزء بايظ", wReject:"ارفض الكل",
  wGoodKg:"كام كيلو سليم؟", wNewBatch:"ابدأ دفعة جديدة", wPickLines:"اختار المخلفات اللي هتدخل الدفعة",
  wStart:"ابدأ الدفعة", wFinish:"خلّص الدفعة", wProblem:"بلّغ عن مشكلة", wWhatMade:"الدفعة طلّعت إيه؟",
  wMadeKg:"كيلو اتعمل", wSaveFinish:"احفظ وخلّص", wNoReady:"مفيش مخلفات مقبولة مستنية دفعة.",
  wActive:"دفعات شغالة", wInBatch:"كيلو في الدفعة", wStarted:"بدأت", wAddStart:"ضيف مخلفات وابدأ",
  p1:"مبلولة زيادة", p2:"الحرارة واطية", p3:"ريحة وحشة / خلطة غلط", p4:"الماكينة عطلانة",
  "Requested":"مطلوب","Scheduled":"اتحدد ميعاد","Collected":"في الطريق","Delivered":"اتسلّم","Rejected - Request":"مرفوض (الطلب)","Rejected - On Site":"مرفوض (في الموقع)",
  "Pending":"مستني","Accepted":"مقبول","Partially Accepted":"مقبول جزئياً","Rejected":"مرفوض",
  "Completed":"خلصت","In Progress":"شغالة","Issue":"فيها مشكلة","Planned":"مخططة","Dispatched":"اتشحنت","In Storage":"في المخزن",
  kg:"كيلو"
}};

/* Arabic waste-type names and icons (shown on the big vendor / worker tiles) */
window.WT_AR = {WT01:"مصاصة القصب (باجاس)",WT02:"طينة مرشحات القصب",WT03:"سفير وأوراق القصب",WT04:"قش الأرز",WT05:"حطب القطن",WT06:"حطب الذرة",WT07:"جريد النخيل",WT08:"مخلفات الموز",WT09:"عروش الطماطم والخضار",WT10:"تفل الزيتون",WT11:"لب وقشر الفاكهة",WT12:"مخلفات تصنيع الخضار",WT13:"مخلفات سوق الخضار والفاكهة",WT14:"بواقي أكل المطابخ",WT15:"مخلفات الحدائق",WT16:"روث البقر",WT17:"روث الجاموس",WT18:"سبلة الدواجن",WT19:"روث الغنم والماعز",WT20:"نوى البلح"};
window.WT_IC = {WT01:"🎋",WT02:"🪣",WT03:"🌾",WT04:"🌾",WT05:"🪵",WT06:"🌽",WT07:"🌴",WT08:"🍌",WT09:"🍅",WT10:"🫒",WT11:"🍊",WT12:"🥬",WT13:"🛒",WT14:"🍲",WT15:"🌿",WT16:"🐄",WT17:"🐃",WT18:"🐔",WT19:"🐐",WT20:"🌰"};
/* Real Baramouda product names (baramouda.com) */
window.PRODUCTS = [
  {n:"Huma Plus",ic:"🟤"},{n:"Huma Plus Pro",ic:"🟫"},{n:"Fulvex",ic:"🧪"},{n:"Organic compost",ic:"🌱"},
  {n:"Bio Spark",ic:"✨"},{n:"Brix Plus",ic:"🍯"},{n:"Bio Nitro Balance",ic:"💧"},{n:"Bio Nitrofix",ic:"🦠"}
];
/* labels added for the sign-in screen and the field-app tab bar */
Object.assign(window.I18N.en,{
  siHead:"Waste-to-value operations, from farm gate to finished product.",
  siText:"Track every vendor request, pickup, intake inspection and processing batch in one place, and see performance against target.",
  siP1:"Vendor requests & pickups",siP1d:"Vendors request, managers schedule, drivers collect.",
  siP2:"Intake & processing",siP2d:"Weigh, inspect and batch waste into Baramouda products.",
  siP3:"KPIs & reports",siP3d:"Rejection, yield and processing time against targets.",
  siStat1:"kg collected",siStat2:"recycling yield",siStat3:"active vendors",
  signIn:"Sign in",signLead:"Choose your workspace and account to continue.",workspace:"Workspace",account:"Account",chooseAcc:"Select an account…",cont:"Continue",
  demoNote:"Prototype environment with sample data. No password needed.",
  tHome:"Home",tNew:"New request",tMine:"My requests",tPickups:"Pickups",tHistory:"History",tIntake:"Intake",tBatches:"Batches",
  open:"Open",received:"Received",kgTotal:"kg delivered",today:"Assigned",done:"Done",waiting:"Waiting",running:"Running",
  signOut:"Sign out"
});
Object.assign(window.I18N.ar,{
  siHead:"تشغيل دورة المخلفات، من المزرعة حتى المنتج النهائي.",
  siText:"تابع كل طلب مورد وكل مشوار جمع وكل فحص استلام وكل دفعة تصنيع في مكان واحد، وشوف الأداء مقارنة بالمستهدف.",
  siP1:"طلبات الموردين والجمع",siP1d:"المورد يطلب، المدير يحدد الميعاد، السواق يجمع.",
  siP2:"الاستلام والتصنيع",siP2d:"وزن وفحص المخلفات وتحويلها لمنتجات برمودة.",
  siP3:"المؤشرات والتقارير",siP3d:"نسبة الرفض والإنتاجية ووقت التصنيع مقابل المستهدف.",
  siStat1:"كيلو اتجمع",siStat2:"نسبة الإنتاج",siStat3:"مورد نشط",
  signIn:"تسجيل الدخول",signLead:"اختار مساحة العمل والحساب.",workspace:"مساحة العمل",account:"الحساب",chooseAcc:"اختار حساب…",cont:"دخول",
  demoNote:"نسخة تجريبية ببيانات نموذجية. مفيش كلمة سر.",
  tHome:"الرئيسية",tNew:"طلب جديد",tMine:"طلباتي",tPickups:"المشاوير",tHistory:"اللي خلص",tIntake:"الاستلام",tBatches:"الدفعات",
  open:"مفتوح",received:"اتستلم",kgTotal:"كيلو اتسلّم",today:"عليّا",done:"خلصت",waiting:"مستني",running:"شغالة",
  signOut:"خروج"
});
Object.assign(window.I18N.en,{ready:"Ready to process",readyD:"load(s) ready to process",wIssues:"Problems",wPlannedFor:"Planned for",wFixed:"Problem fixed – continue",wFixedNote:"Fixed earlier",wTooMuch:"Output cannot be more than the input:",pickupOn:"Pickup",dOnWay:"Saved – drive safe to Baramouda",wArriving:"Trucks on the way",wConfirm:"Truck arrived – weigh & check",wWeighCheck:"Weigh and check the waste",wWeigh:"Weight on the scale (kg)",wInspect:"Is it good for processing?",wSendProc:"Save – send good waste to processing",wSentProc:"Saved. Good waste sent to processing.",wNeedKg:"Enter the weight for every waste",wNeedCheck:"Choose good / part bad / reject for every waste"});
Object.assign(window.I18N.ar,{ready:"جاهز للدفعة",readyD:"حمولات جاهزة للتصنيع",wIssues:"مشاكل",wPlannedFor:"مخططة يوم",wFixed:"المشكلة اتحلت – كمّل",wFixedNote:"اتحلت قبل كده",wTooMuch:"الناتج مينفعش يكون أكتر من الداخل:",pickupOn:"ميعاد الجمع",dOnWay:"اتحفظ – توصل بالسلامة",wArriving:"عربيات في الطريق",wConfirm:"العربية وصلت – اوزن وافحص",wWeighCheck:"اوزن وافحص المخلفات",wWeigh:"الوزن على الميزان (كيلو)",wInspect:"تنفع للتصنيع؟",wSendProc:"احفظ – ابعت السليم للتصنيع",wSentProc:"اتحفظ. السليم راح للتصنيع.",wNeedKg:"اكتب الوزن لكل نوع",wNeedCheck:"اختار سليم / جزء بايظ / ارفض لكل نوع"});
Object.assign(window.I18N.en,{tDash:"My dashboard",dbVendor:"Your waste with Baramouda",dbDriver:"Your pickups",dbRecv:"Plant receiving",dbProc:"Plant production",
 dbSent:"waste sent",dbAcc:"accepted",dbReqs:"requests",dbQuality:"Quality of your waste",dbQualityD:"Share of your waste that passed inspection",dbTarget:"Target",
 dbByType:"Accepted kg by waste type",dbMonth:"Waste per month",dbMadeInto:"Your waste became",dbMadeIntoD:"Baramouda products made in batches that used your waste",
 dbDone:"pickups done",dbKgCol:"collected",dbCant:"couldn't collect",dbSuccess:"Pickup success",dbSuccessD:"Pickups collected out of all assigned and attempted",
 dbNext:"Next pickup",dbNoNext:"No pickup scheduled",dbPerMonth:"Pickups per month",dbTopV:"Vendors you serve most",
 dbLoads:"loads checked",dbWeighed:"weighed",dbWaiting:"trucks on the way",dbAccRate:"Acceptance rate",dbAccRateD:"Accepted kg out of all weighed kg",dbRejType:"Rejected kg by waste type",
 dbRunning:"batches running",dbFinished:"batches finished",dbProduced:"produced",dbYield:"Average yield",dbYieldD:"Product kg out of waste kg, finished batches",
 dbDays:"Average days per batch",dbDaysD:"Lower is better",dbBatchY:"Yield of recent batches",dbByProd:"kg produced by product",days:"days",
 dbOk:"On target",dbLow:"Below target",dbNone:"Nothing yet"});
Object.assign(window.I18N.ar,{tDash:"لوحتي",dbVendor:"مخلفاتك مع برمودة",dbDriver:"مشاويرك",dbRecv:"استلام المصنع",dbProc:"إنتاج المصنع",
 dbSent:"اللي بعته",dbAcc:"اتقبل",dbReqs:"طلبات",dbQuality:"جودة مخلفاتك",dbQualityD:"نسبة المخلفات اللي عدّت الفحص",dbTarget:"الهدف",
 dbByType:"الكيلو المقبول حسب النوع",dbMonth:"المخلفات كل شهر",dbMadeInto:"مخلفاتك اتحولت لـ",dbMadeIntoD:"منتجات برمودة اللي اتعملت من دفعات فيها مخلفاتك",
 dbDone:"مشوار خلص",dbKgCol:"اتجمع",dbCant:"ماتجمعش",dbSuccess:"نجاح المشاوير",dbSuccessD:"المشاوير اللي اتجمعت من كل اللي اتحاول",
 dbNext:"المشوار الجاي",dbNoNext:"مفيش مشوار متحدد",dbPerMonth:"مشاوير كل شهر",dbTopV:"أكتر موردين بتروحلهم",
 dbLoads:"حمولة اتفحصت",dbWeighed:"اتوزن",dbWaiting:"عربية في الطريق",dbAccRate:"نسبة القبول",dbAccRateD:"الكيلو المقبول من كل الكيلو الموزون",dbRejType:"الكيلو المرفوض حسب النوع",
 dbRunning:"دفعة شغالة",dbFinished:"دفعة خلصت",dbProduced:"اتنتج",dbYield:"متوسط الناتج",dbYieldD:"كيلو المنتج من كيلو المخلفات، الدفعات اللي خلصت",
 dbDays:"متوسط أيام الدفعة",dbDaysD:"الأقل أحسن",dbBatchY:"ناتج آخر الدفعات",dbByProd:"الكيلو المنتج حسب المنتج",days:"يوم",
 dbOk:"في الهدف",dbLow:"تحت الهدف",dbNone:"لسه مفيش"});
Object.assign(window.I18N.en,{vNext:"Next",vDetails:"When and how much?",vDetailsD:"Choose the day you want the pickup and about how many kg you have",vDate:"Pickup day you prefer",vTomorrow:"Tomorrow",vIn3:"In 3 days",vNextWeek:"Next week",vEst:"About how many kg?",vNeedKg:"Enter about how many kg for each waste type",vNeedDate:"Choose a pickup day from tomorrow on",wantedOn:"Wanted on",vendorSaid:"vendor said",
 regQ:"New vendor?",regBtn:"Register as a vendor",regTitle:"Register as a vendor",regSub:"Farms, factories, markets and collection points can join Baramouda here",regName:"Farm or company name",regNameP:"e.g. El Nour Date Farm",regLoc:"Location",regLocP:"City, Governorate",regContact:"Contact person",regPhone:"Mobile number",regEmail:"Email (optional)",regWaste:"What waste do you usually have? (optional)",regBtnGo:"Create my account",regNeed:"Fill in name, location, contact person and mobile",regBadPhone:"Enter a valid Egyptian mobile number",regExists:"This mobile number is already registered – sign in instead",regDone:"Welcome to Baramouda"});
Object.assign(window.I18N.ar,{vNext:"التالي",vDetails:"إمتى وكام كيلو؟",vDetailsD:"اختار اليوم اللي عايز العربية تيجي فيه وتقريباً عندك كام كيلو",vDate:"اليوم اللي تحبه",vTomorrow:"بكرة",vIn3:"بعد ٣ أيام",vNextWeek:"الأسبوع الجاي",vEst:"تقريباً كام كيلو؟",vNeedKg:"اكتب تقريباً كام كيلو لكل نوع",vNeedDate:"اختار يوم من بكرة أو بعد كده",wantedOn:"مطلوب يوم",vendorSaid:"المورد قال",
 regQ:"مورد جديد؟",regBtn:"سجّل كمورد",regTitle:"سجّل كمورد",regSub:"المزارع والمصانع والأسواق ونقط التجميع يقدروا ينضموا لبرمودة من هنا",regName:"اسم المزرعة أو الشركة",regNameP:"مثلاً مزرعة النور للبلح",regLoc:"المكان",regLocP:"المدينة، المحافظة",regContact:"الشخص المسؤول",regPhone:"رقم الموبايل",regEmail:"الإيميل (اختياري)",regWaste:"عادةً عندك مخلفات إيه؟ (اختياري)",regBtnGo:"اعمل حسابي",regNeed:"اكتب الاسم والمكان والشخص المسؤول والموبايل",regBadPhone:"اكتب رقم موبايل مصري صحيح",regExists:"الرقم ده متسجل قبل كده – ادخل بحسابك",regDone:"أهلاً بيك في برمودة"});

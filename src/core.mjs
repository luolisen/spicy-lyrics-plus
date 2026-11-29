import { foldKana, foldLatin, romanized } from "./transliteration.mjs";
import { hasInternationalEdition, internationalEditions, trailingEdition } from "./edition-markers.mjs";
import { internationalCredit, internationalNotice, internationalPlaceholder } from "./credit-markers.mjs";

const PROVIDER_LABELS = ["Apple Music", "Spotify", "Spicy Lyrics", "Unison"];
const STAGED = "<!-- spicy-lyrics-cn-fallback:stage:v1 -->";
const STORE = "lyricsStore";
export const PROVIDERS = new Set(["netease", "kugou", "qqmusic", "lrclib"]);
export const trim = (value) => typeof value === "string" ? value.trim() : "";
// OpenCC TSCharacters first-choice character mappings, Apache-2.0 (vendor/opencc-LICENSE.txt).
// Ambiguous whole phrases are not guessed. Retain source strings in diagnostics.
const HAN_PAIRS = `㑯㑔㑳㑇㑶㐹㓨刾㗲𠵾㘚㘎㜄㚯㜏㛣㜢𡞱㠏㟆㠣𫵷㥮㤘㩜㨫㩳㧐㩵擜㺏𤠋䁪𥇢䁻䀥䃮鿎䊷䌶䋙䌺䋚䌻䋹䌿䋻䌾䍦䍠䎱䎬䓣𬜯䙡䙌䜀䜧䝼䞍䡵𫟦䥇䦂䥑鿏䥕𬭯䥱䥾䦛䦶䦟䦷䧢𨸟䮄𫠊䯀䯅䰾鲃䱷䲣䱽䲝䲁鳚䲘鳤䴉鹮丟丢並并乾干亂乱亙亘亞亚佇伫佈布佔占併并來来侖仑侶侣侷局俁俣係系俔伣俠侠俥伡俬私倀伥倆俩倈俫倉仓個个們们倖幸倫伦倲㑈偉伟偑㐽側侧偵侦偽伪傌㐷傑杰傖伧傘伞備备傢家傭佣傯偬傳传傴伛債债傷伤傾倾僂偻僅仅僉佥僑侨僕仆僞伪僤𫢸
僥侥僨偾僱雇價价儀仪儁俊儂侬億亿儈侩儉俭儎傤儐傧儔俦儕侪儘尽償偿優优儲储儷俪儸㑩儺傩儻傥儼俨兇凶兌兑兒儿兗兖內内兩两冊册冑胄冪幂凈净凍冻凜凛凱凯別别刪删剄刭則则剋克剎刹剗刬剛刚剝剥剮剐剴剀創创剷铲劃划劄札劇剧劉刘劊刽劌刿劍剑劏㓥劑剂劚㔉勁劲動动務务勛勋勝胜勞劳勢势勣𪟝勩勚勱劢勳勋勵励勸劝勻匀匭匦匯汇匱匮區区協协卹恤卻却卽即厙厍厠厕厤历厭厌厲厉厴厣參参叄叁叢丛吒咤吳吴吶呐呂吕咼呙員员唄呗唸念問问啓启
啞哑啟启啢唡喎㖞喚唤喪丧喫吃喬乔單单喲哟嗆呛嗇啬嗊唝嗎吗嗚呜嗩唢嗰𠮶嗶哔嘆叹嘍喽嘓啯嘔呕嘖啧嘗尝嘜唛嘩哗嘮唠嘯啸嘰叽嘵哓嘸呒嘽啴噁恶噓嘘噚㖊噝咝噠哒噥哝噦哕噯嗳噲哙噴喷噸吨噹当嚀咛嚇吓嚌哜嚐尝嚕噜嚙啮嚥咽嚦呖嚧𠰷嚨咙嚮向嚲亸嚳喾嚴严嚶嘤囀啭囁嗫囂嚣囅冁囈呓囉啰囌苏囑嘱囪囱圇囵國国圍围園园圓圆圖图團团垻坝埡垭埨𫭢埰采執执堅坚堊垩堖垴堝埚堯尧報报場场塊块塋茔塏垲塒埘塗涂塚冢塢坞塤埙塵尘塸𫭟塹堑塿𪣻墊垫
墜坠墠𫮃墮堕墰坛墳坟墶垯墻墙墾垦壇坛壋垱壎埙壓压壗𡋤壘垒壙圹壚垆壜坛壞坏壟垄壠垅壢坜壩坝壪塆壯壮壺壶壼壸壽寿夠够夢梦夥伙夾夹奐奂奧奥奩奁奪夺奬奖奮奋奼姹妝妆姍姗姦奸娙𫰛娛娱婁娄婦妇婭娅媧娲媯妫媰㛀媼媪媽妈嫋袅嫗妪嫵妩嫺娴嫻娴嫿婳嬀妫嬃媭嬈娆嬋婵嬌娇嬙嫱嬡嫒嬤嬷嬪嫔嬰婴嬸婶孃娘孋㛤孌娈孫孙學学孻𡥧孿孪宮宫寀采寢寝實实寧宁審审寫写寬宽寵宠寶宝將将專专尋寻對对導导尷尴屆届屍尸屓屃屜屉屢屡層层屨屦屬属岡冈
峯峰峴岘島岛峽峡崍崃崑昆崗岗崙仑崢峥崬岽嵐岚嵗岁嵽𫶇嵾㟥嶁嵝嶄崭嶇岖嶔嵚嶗崂嶠峤嶢峣嶧峄嶨峃嶮崄嶸嵘嶺岭嶼屿嶽岳巋岿巒峦巔巅巖岩巘𪩘巰巯巹卺帥帅師师帳帐帶带幀帧幃帏幓㡎幗帼幘帻幟帜幣币幫帮幬帱幷并幹干幾几庫库廁厕廂厢廄厩廈厦廎庼廕荫廚厨廝厮廞𫷷廟庙廠厂廡庑廢废廣广廩廪廬庐廳厅弒弑弔吊弳弪張张強强彄𫸩彆别彈弹彌弥彎弯彔录彙汇彠彟彥彦彫雕彲彨彿佛後后徑径從从徠徕復复徵征徹彻恆恒恥耻悅悦悞悮悵怅悶闷悽凄
惡恶惱恼惲恽惻恻愛爱愜惬愨悫愴怆愷恺愾忾慄栗態态慍愠慘惨慚惭慟恸慣惯慤悫慪怄慫怂慮虑慳悭慶庆慺㥪慼戚慾欲憂忧憊惫憐怜憑凭憒愦憖慭憚惮憤愤憫悯憮怃憲宪憶忆懇恳應应懌怿懍懔懞蒙懟怼懣懑懤㤽懨恹懲惩懶懒懷怀懸悬懺忏懼惧懾慑戀恋戇戆戔戋戧戗戩戬戰战戱戯戲戏戶户扞捍拋抛拚拼挩捝挱挲挾挟捨舍捫扪捱挨捲卷掃扫掄抡掆㧏掗挜掙挣掛挂採采揀拣揚扬換换揮挥揯搄損损搖摇搗捣搧扇搵揾搶抢摑掴摜掼摟搂摯挚摳抠摶抟摺折摻掺撈捞
撏挦撐撑撓挠撝㧑撟挢撣掸撥拨撫抚撲扑撳揿撻挞撾挝撿捡擁拥擄掳擇择擊击擋挡擓㧟擔担據据擠挤擡抬擣捣擬拟擯摈擰拧擱搁擲掷擴扩擷撷擺摆擻擞擼撸擽㧰擾扰攄摅攆撵攏拢攔拦攖撄攙搀攛撺攜携攝摄攢攒攣挛攤摊攪搅攬揽敎教敓敚敗败敘叙敵敌數数斂敛斃毙斆敩斕斓斬斩斷断於于旂旗旣既昇升時时晉晋晛𬀪晝昼暈晕暉晖暐𬀩暘旸暢畅暫暂曄晔曆历曇昙曉晓曏向曖暧曠旷曥𣆐曨昽曬晒書书會会朥𦛨朧胧朮术東东枴拐柵栅柺拐査查桱𣐕桿杆梔栀梘枧
梜𬂩條条梟枭梲棁棄弃棊棋棖枨棗枣棟栋棡㭎棧栈棲栖棶梾椏桠椲㭏楊杨楓枫楨桢業业極极榘矩榦干榪杩榮荣榲榅榿桤構构槍枪槓杠槤梿槧椠槨椁槮椮槳桨槶椢槼椝樁桩樂乐樅枞樑梁樓楼標标樞枢樢㭤樣样樧榝樫㭴樳桪樸朴樹树樺桦樿椫橈桡橋桥機机橢椭橫横橯𣓿檁檩檉柽檔档檜桧檟槚檢检檣樯檮梼檯台檳槟檸柠檻槛櫃柜櫍𬃊櫓橹櫚榈櫛栉櫝椟櫞橼櫟栎櫥橱櫧槠櫨栌櫪枥櫫橥櫬榇櫱蘖櫳栊櫸榉櫻樱欄栏欅榉權权欏椤欒栾欓𣗋欖榄欞棂欽钦歎叹歐欧歟欤
歡欢歲岁歷历歸归歿殁殘残殞殒殤殇殨㱮殫殚殭僵殮殓殯殡殰㱩殲歼殺杀殻壳殼壳毀毁毆殴毿毵氂牦氈毡氌氇氣气氫氢氬氩氳氲氾泛汎泛汙污決决沒没沖冲況况泝溯洩泄洶汹浹浃浿𬇙涇泾涗涚涼凉淒凄淚泪淥渌淨净淩凌淪沦淵渊淶涞淺浅渙涣減减渢沨渦涡測测渾浑湊凑湋𣲗湞浈湧涌湯汤溈沩準准溝沟溫温溮浉溳涢溼湿滄沧滅灭滌涤滎荥滙汇滬沪滯滞滲渗滷卤滸浒滻浐滾滚滿满漁渔漊溇漍𬇹漚沤漢汉漣涟漬渍漲涨漵溆漸渐漿浆潁颍潑泼潔洁潕𣲘潙沩潚㴋
潛潜潤润潯浔潰溃潷滗潿涠澀涩澆浇澇涝澐沄澗涧澠渑澤泽澦滪澩泶澫𬇕澮浍澱淀澾㳠濁浊濃浓濄㳡濆𣸣濕湿濘泞濚溁濛蒙濜浕濟济濤涛濧㳔濫滥濰潍濱滨濺溅濼泺濾滤瀂澛瀅滢瀆渎瀇㲿瀉泻瀋沈瀏浏瀕濒瀘泸瀝沥瀟潇瀠潆瀦潴瀧泷瀨濑瀰弥瀲潋瀾澜灃沣灄滠灑洒灒𪷽灕漓灘滩灙𣺼灝灏灡㳕灣湾灤滦灧滟灩滟災灾為为烏乌烴烃無无煉炼煒炜煙烟煢茕煥焕煩烦煬炀煱㶽熅煴熒荧熗炝熰𬉼熱热熲颎熾炽燀𬊤燁烨燈灯燉炖燒烧燖𬊈燙烫燜焖營营燦灿燬毁燭烛
燴烩燶㶶燻熏燼烬燾焘爍烁爐炉爛烂爭争爲为爺爷爾尔牀床牆墙牘牍牴抵牽牵犖荦犛牦犢犊犧牺狀状狹狭狽狈猙狰猶犹猻狲獁犸獃呆獄狱獅狮獎奖獨独獪狯獫猃獮狝獰狞獱㺍獲获獵猎獷犷獸兽獺獭獻献獼猕玀猡現现琱雕琺珐琿珲瑋玮瑒玚瑣琐瑤瑶瑩莹瑪玛瑲玱璉琏璊𫞩璕𬍤璗𬍡璡琎璣玑璦瑷璫珰璯㻅環环璵玙璸瑸璽玺璿璇瓅𬍛瓊琼瓏珑瓔璎瓚瓒瓛𤩽甌瓯甕瓮產产産产畝亩畢毕畫画異异畵画當当疇畴疊叠痙痉痠酸痾疴瘂痖瘋疯瘍疡瘓痪瘞瘗瘡疮瘧疟瘮瘆
瘲疭瘺瘘瘻瘘療疗癆痨癇痫癉瘅癒愈癘疠癟瘪癡痴癢痒癤疖癥症癧疬癩癞癬癣癭瘿癮瘾癰痈癱瘫癲癫發发皁皂皚皑皰疱皸皲皺皱盃杯盜盗盞盏盡尽監监盤盘盧卢盪荡眞真眥眦眾众睍𪾢睏困睜睁睞睐瞘眍瞜䁖瞞瞒瞶瞆瞼睑矇蒙矓眬矚瞩矯矫硃朱硜硁硤硖硨砗硯砚碕埼碩硕碭砀碸砜確确碼码碽䂵磑硙磚砖磠硵磣碜磧碛磯矶磽硗磾䃅礄硚礎础礐𬒈礙碍礦矿礪砺礫砾礬矾礱砻祕秘祿禄禍祸禎祯禕祎禡祃禦御禪禅禮礼禰祢禱祷禿秃秈籼稅税稈秆稏䅉稜棱稟禀種种
稱称穀谷穇䅟穌稣積积穎颖穠秾穡穑穢秽穩稳穫获穭穞窩窝窪洼窮穷窯窑窵窎窶窭窺窥竄窜竅窍竇窦竈灶竊窃竪竖競竞筆笔筍笋筧笕筴䇲箇个箋笺箏筝箚札節节範范築筑篋箧篔筼篠筿篢𬕂篤笃篩筛篳筚篸𥮾簀箦簍篓簑蓑簞箪簡简簣篑簫箫簹筜簽签簾帘籃篮籅𥫣籌筹籔䉤籙箓籛篯籜箨籟籁籠笼籤签籩笾籪簖籬篱籮箩籲吁粵粤糉粽糝糁糞粪糧粮糰团糲粝糴籴糶粜糹纟糾纠紀纪紂纣紃𬘓約约紅红紆纡紇纥紈纨紉纫紋纹納纳紐纽紓纾純纯紕纰紖纼紗纱紘纮紙纸
級级紛纷紜纭紝纴紞𬘘紡纺紬䌷紮扎細细紱绂紲绁紳绅紵纻紹绍紺绀紼绋紿绐絀绌終终絃弦組组絅䌹絆绊絎绗結结絕绝絛绦絝绔絞绞絡络絢绚給给絨绒絪𬘡絰绖統统絲丝絳绛絶绝絹绢絺𫄨綁绑綃绡綄𬘫綆绠綈绨綉绣綌绤綎𬘩綏绥綐䌼綑捆經经綖𫄧綜综綝𬘭綞缍綠绿綡𫟅綢绸綣绻綧𬘯綪𬘬綫线綬绶維维綯绹綰绾綱纲網网綳绷綴缀綵彩綸纶綹绺綺绮綻绽綽绰綾绫綿绵緄绲緇缁緊紧緋绯緑绿緒绪緓绬緔绱緗缃緘缄緙缂線线緝缉緞缎締缔緡缗緣缘緦缌編编緩缓
緬缅緯纬緱缑緲缈練练緶缏緹缇緻致緼缊縈萦縉缙縊缢縋缒縐绉縑缣縕缊縗缞縛缚縝缜縞缟縟缛縣县縧绦縫缝縭缡縮缩縯𬙂縱纵縲缧縳䌸縴纤縵缦縶絷縷缕縹缥總总績绩繃绷繅缫繆缪繒缯織织繕缮繚缭繞绕繡绣繢缋繩绳繪绘繫系繭茧繮缰繯缳繰缲繳缴繶𫄷繸䍁繹绎繻𦈡繼继繽缤繾缱繿䍀纁𫄸纆𬙊纇颣纈缬纊纩續续纍累纏缠纓缨纔才纕𬙋纖纤纘缵纜缆缽钵罃䓨罈坛罌罂罎坛罰罚罵骂罷罢羅罗羆罴羈羁羋芈羣群羥羟羨羡義义羶膻習习翫玩翬翚翹翘翽翙耬耧
耮耢聖圣聞闻聯联聰聪聲声聳耸聵聩聶聂職职聹聍聽听聾聋肅肃脅胁脈脉脛胫脣唇脩修脫脱脹胀腎肾腖胨腡脶腦脑腫肿腳脚腸肠膃腽膕腘膚肤膞䏝膠胶膢𦝼膩腻膽胆膾脍膿脓臉脸臍脐臏膑臘腊臚胪臟脏臠脔臢臜臥卧臨临臺台與与興兴舉举舊旧舖铺舘馆艙舱艤舣艦舰艫舻艱艰艷艳芻刍苧苎茲兹荊荆莊庄莖茎莢荚莧苋華华菴庵菸烟萇苌萊莱萬万萴荝萵莴葉叶葒荭葤荮葦苇葯药葷荤蒍𫇭蒐搜蒓莼蒔莳蒕蒀蒞莅蒼苍蓀荪蓆席蓋盖蓮莲蓯苁蓴莼蓽荜蔄𬜬蔔卜蔘参
蔞蒌蔣蒋蔥葱蔦茑蔭荫蔯𫈟蔿𫇭蕁荨蕆蒇蕎荞蕒荬蕓芸蕕莸蕘荛蕢蒉蕩荡蕪芜蕭萧蕷蓣薀蕰薈荟薊蓟薌芗薑姜薔蔷薘荙薟莶薦荐薩萨薴苧薵䓓薹苔薺荠藍蓝藎荩藝艺藥药藪薮藭䓖藴蕴藶苈藹蔼藺蔺蘀萚蘄蕲蘆芦蘇苏蘊蕴蘋苹蘚藓蘞蔹蘟𦻕蘢茏蘭兰蘺蓠蘿萝虆蔂虉𬟁處处虛虚虜虏號号虧亏虯虬蛺蛱蛻蜕蜆蚬蝀𬟽蝕蚀蝟猬蝦虾蝨虱蝸蜗螄蛳螞蚂螢萤螮䗖螻蝼螿螀蟄蛰蟈蝈蟎螨蟣虮蟬蝉蟯蛲蟲虫蟳𫊻蟶蛏蟻蚁蠁蚃蠅蝇蠆虿蠍蝎蠐蛴蠑蝾蠔蚝蠟蜡蠣蛎蠨蟏蠱蛊
蠶蚕蠻蛮衆众衊蔑術术衕同衚胡衛卫衝冲袞衮袷夹裊袅裏里補补裝装裡里製制複复褌裈褘袆褲裤褳裢褸褛褻亵襀𫌀襇裥襉裥襏袯襖袄襝裣襠裆襤褴襪袜襬摆襯衬襲袭襴襕覈核見见覎觃規规覓觅視视覘觇覡觋覥觍覦觎親亲覬觊覯觏覲觐覷觑覺觉覽览覿觌觀观觴觞觶觯觸触訁讠訂订訃讣計计訊讯訌讧討讨訏𬣙訐讦訒讱訓训訕讪訖讫託托記记訛讹訝讶訟讼訢䜣訣诀訥讷訩讻訪访設设許许訴诉訶诃診诊註注証证詀𧮪詁诂詆诋詎讵詐诈詒诒詔诏評评詖诐詗诇詘诎
詛诅詝𬣞詞词詠咏詡诩詢询詣诣試试詩诗詪𬣳詫诧詬诟詭诡詮诠詰诘話话該该詳详詵诜詷𫍣詼诙詿诖誄诔誅诛誆诓誇夸誌志認认誑诳誒诶誕诞誘诱誚诮語语誠诚誡诫誣诬誤误誥诰誦诵誨诲說说説说誰谁課课誶谇誹诽誼谊誾訚調调諂谄諄谆談谈諉诿請请諍诤諏诹諑诼諒谅諓𬣡論论諗谂諛谀諜谍諝谞諞谝諟𬤊諡谥諢诨諤谔諦谛諧谐諫谏諭谕諮咨諱讳諲𬤇諳谙諴𫍯諶谌諷讽諸诸諺谚諼谖諾诺謀谋謁谒謂谓謄誊謅诌謊谎謎谜謏𫍲謐谧謔谑謖谡謗谤謙谦謚谥講讲
謝谢謠谣謡谣謨谟謫谪謬谬謭谫謳讴謹谨謾谩譁哗證证譎谲譏讥譓𬤝譖谮識识譙谯譚谭譜谱譞𫍽譟噪譫谵譭毁譯译議议譴谴護护譸诪譽誉譾谫讀读讅谉變变讋詟讌䜩讎雠讒谗讓让讕谰讖谶讚赞讜谠讞谳谿溪豈岂豎竖豐丰豔艳豬猪豶豮貍狸貓猫貙䝙貝贝貞贞貟贠負负財财貢贡貧贫貨货販贩貪贪貫贯責责貯贮貰贳貲赀貳贰貴贵貶贬買买貸贷貺贶費费貼贴貽贻貿贸賀贺賁贲賂赂賃赁賄贿賅赅資资賈贾賊贼賑赈賒赊賓宾賕赇賙赒賚赉賜赐賞赏賠赔賡赓賢贤賣卖
賤贱賦赋賧赕質质賫赍賬账賭赌賰䞐賴赖賵赗賺赚賻赙購购賽赛賾赜贄贽贅赘贇赟贈赠贊赞贋赝贍赡贏赢贐赆贓赃贔赑贖赎贗赝贛赣贜赃赬赪趕赶趙赵趨趋趲趱跡迹踐践踰逾踴踊蹌跄蹕跸蹟迹蹠跖蹣蹒蹤踪蹺跷躂跶躉趸躊踌躋跻躍跃躎䟢躑踯躒跞躓踬躕蹰躚跹躡蹑躥蹿躦躜躪躏軀躯車车軋轧軌轨軍军軏𫐄軑轪軒轩軔轫軛轭軝𬨂軟软軤轷軫轸軲轱軸轴軹轵軺轺軻轲軼轶軾轼較较輄𨐈輅辂輇辁輈辀載载輊轾輋𪨶輒辄輓挽輔辅輕轻輗𫐐輛辆輜辎輝辉輞辋輟辍
輥辊輦辇輩辈輪轮輬辌輮𫐓輯辑輳辏輶𬨎輸输輻辐輼辒輾辗輿舆轀辒轂毂轄辖轅辕轆辘轉转轍辙轎轿轔辚轟轰轡辔轢轹轤轳辦办辭辞辮辫辯辩農农迴回逕径這这連连週周進进遊游運运過过達达違违遙遥遜逊遞递遠远遡溯適适遲迟遶绕遷迁選选遺遗遼辽邁迈還还邇迩邊边邏逻邐逦郟郏郵邮鄆郓鄉乡鄒邹鄔邬鄖郧鄧邓鄩𬩽鄭郑鄰邻鄲郸鄳𫑡鄴邺鄶郐鄺邝酇酂酈郦醃腌醖酝醜丑醞酝醟蒏醣糖醫医醬酱醱酦醲𬪩釀酿釁衅釃酾釅酽釋释釐厘釒钅釓钆釔钇釕钌釗钊
釘钉釙钋針针釣钓釤钐釦扣釧钏釩钒釴𬬩釵钗釷钍釹钕釺钎釾䥺釿𬬱鈀钯鈁钫鈃钘鈄钭鈅钥鈇𫓧鈈钚鈉钠鈍钝鈎钩鈐钤鈑钣鈒钑鈔钞鈕钮鈞钧鈡钟鈣钙鈥钬鈦钛鈧钪鈮铌鈰铈鈳钶鈴铃鈷钴鈸钹鈹铍鈺钰鈽钸鈾铀鈿钿鉀钾鉅巨鉆钻鉈铊鉉铉鉊𬬿鉋铇鉍铋鉑铂鉕钷鉗钳鉚铆鉛铅鉝𫟷鉞钺鉢钵鉤钩鉥𬬸鉦钲鉧𬭁鉬钼鉭钽鉮𬬹鉳锫鉶铏鉷𫟹鉸铰鉺铒鉻铬鉿铪銀银銃铳銅铜銈𫓯銍铚銑铣銓铨銖铢銘铭銚铫銛铦銜衔銠铑銣铷銥铱銦铟銨铵銩铥銪铕銫铯銬铐銱铞銳锐
銶𨱇銷销銹锈銻锑銼锉鋁铝鋃锒鋅锌鋇钡鋌铤鋏铗鋐𬭎鋒锋鋗𫓶鋙铻鋝锊鋟锓鋣铘鋤锄鋥锃鋦锔鋨锇鋩铓鋪铺鋭锐鋮铖鋯锆鋰锂鋱铽鋶锍鋸锯鋹𬬮鋼钢錀𬬭錁锞錄录錆锖錇锫錈锩錏铔錐锥錒锕錕锟錘锤錙锱錚铮錛锛錞𬭚錟锬錠锭錡锜錢钱錤𫓹錦锦錨锚錩锠錫锡錮锢錯错録录錳锰錶表錸铼錼镎鍀锝鍁锨鍃锪鍅钫鍆钔鍇锴鍈锳鍊炼鍋锅鍍镀鍔锷鍘铡鍚钖鍛锻鍠锽鍤锸鍥锲鍩锘鍬锹鍭𬭤鍰锾鍵键鍶锶鍺锗鍼针鍾钟鎂镁鎄锿鎇镅鎊镑鎌镰鎓𬭩鎔镕鎖锁鎘镉鎚锤
鎛镈鎝𨱏鎡镃鎢钨鎣蓥鎦镏鎧铠鎩铩鎪锼鎬镐鎭镇鎮镇鎰镒鎲镋鎳镍鎵镓鎶鿔鎸镌鎿镎鏃镞鏇旋鏈链鏌镆鏍镙鏏𬭬鏐镠鏑镝鏗铿鏘锵鏜镗鏝镘鏞镛鏟铲鏡镜鏢镖鏤镂鏨錾鏰镚鏵铧鏷镤鏹镪鏺䥽鏻𬭸鏽锈鐃铙鐄𨱑鐇𫔍鐋铴鐍𫔎鐏𨱔鐐镣鐒铹鐓镦鐔镡鐘钟鐙镫鐝镢鐠镨鐥䦅鐦锎鐧锏鐨镄鐩𬭼鐫镌鐮镰鐯䦃鐲镯鐳镭鐵铁鐶镮鐸铎鐺铛鐽𫟼鐿镱鑄铸鑊镬鑌镔鑑鉴鑒鉴鑔镲鑕锧鑞镴鑠铄鑣镳鑥镥鑪𬬻鑭镧鑰钥鑱镵鑲镶鑷镊鑹镩鑼锣鑽钻鑾銮鑿凿钁镢钂镋長长門门
閂闩閃闪閆闫閈闬閉闭開开閌闶閎闳閏闰閑闲閒闲間间閔闵閘闸閡阂閣阁閤合閥阀閨闺閩闽閫阃閬阆閭闾閱阅閲阅閶阊閹阉閻阎閼阏閽阍閾阈閿阌闃阒闆板闇暗闈闱闉𬮱闊阔闋阕闌阑闍阇闐阗闑𫔶闒阘闓闿闔阖闕阙闖闯關关闞阚闠阓闡阐闢辟闤阛闥闼陘陉陝陕陞升陣阵陰阴陳陈陸陆陽阳隉陧隊队階阶隑𬮿隕陨際际隤𬯎隨随險险隮𬯀隯陦隱隐隴陇隸隶隻只雋隽雖虽雙双雛雏雜杂雞鸡離离難难雲云電电霑沾霢霡霧雾霽霁靂雳靄霭靆叇靈灵靉叆靚靓靜静靝靔
靦腼靨靥鞏巩鞝绱鞦秋鞽鞒韁缰韃鞑韆千韉鞯韋韦韌韧韍韨韓韩韙韪韜韬韝鞲韞韫韻韵響响頁页頂顶頃顷項项順顺頇顸須须頊顼頌颂頍𫠆頎颀頏颃預预頑顽頒颁頓顿頔𬱖頗颇領领頜颌頠𬱟頡颉頤颐頦颏頫𫖯頭头頮颒頰颊頲颋頴颕頵𫖳頷颔頸颈頹颓頻频頽颓顆颗題题額额顎颚顏颜顒颙顓颛顔颜顗𫖮願愿顙颡顛颠類类顢颟顥颢顧顾顫颤顬颥顯显顰颦顱颅顳颞顴颧風风颭飐颮飑颯飒颱台颳刮颶飓颸飔颺飏颻飖颼飕飀飗飄飘飆飙飈飚飛飞飠饣飢饥飣饤飥饦飩饨
飪饪飫饫飭饬飯饭飱飧飲饮飴饴飼饲飽饱飾饰飿饳餃饺餄饸餅饼餈糍餉饷養养餌饵餎饹餏饻餑饽餒馁餓饿餕馂餖饾餗𫗧餘余餚肴餛馄餜馃餞饯餡馅館馆餬糊餱糇餳饧餵喂餶馉餷馇餸𩠌餺馎餼饩餾馏餿馊饁馌饃馍饅馒饈馐饉馑饊馓饋馈饌馔饑饥饒饶饗飨饘𫗴饜餍饞馋饢馕馬马馭驭馮冯馱驮馳驰馴驯馹驲馼𫘜駁驳駃𫘝駉𬳶駐驻駑驽駒驹駓𬳵駔驵駕驾駘骀駙驸駛驶駝驼駟驷駡骂駢骈駪𬳽駭骇駰骃駱骆駸骎駼𬳿駿骏騁骋騂骍騄𫘧騅骓騊𫘦騌骔騍骒騎骑騏骐騑𬴂
騖骛騙骗騞𬴃騠𫘨騤骙騧䯄騫骞騭骘騮骝騰腾騱𫘬騵𫘪騶驺騷骚騸骟騾骡驀蓦驁骜驂骖驃骠驄骢驅驱驊骅驌骕驍骁驎𬴊驏骣驕骄驗验驚惊驛驿驟骤驢驴驤骧驥骥驦骦驪骊驫骉骯肮髏髅髒脏體体髕髌髖髋髮发鬆松鬍胡鬚须鬢鬓鬥斗鬧闹鬨哄鬩阋鬮阄鬱郁鬹鬶魎魉魘魇魚鱼魛鱽魟𫚉魢鱾魨鲀魯鲁魴鲂魷鱿魺鲄鮀𬶍鮁鲅鮃鲆鮆𫚖鮈𬶋鮊鲌鮋鲉鮍鲏鮎鲇鮐鲐鮑鲍鮒鲋鮓鲊鮚鲒鮜鲘鮝鲞鮞鲕鮟𩽾鮠𬶏鮡𬶐鮣䲟鮦鲖鮪鲔鮫鲛鮭鲑鮮鲜鮳鲓鮶鲪鮸𩾃鮺鲝鯀鲧鯁鲠鯇鲩
鯉鲤鯊鲨鯒鲬鯔鲻鯕鲯鯖鲭鯗鲞鯛鲷鯝鲴鯡鲱鯢鲵鯤鲲鯧鲳鯨鲸鯪鲮鯫鲰鯰鲶鯴鲺鯷鳀鯻𬶟鯽鲫鯿鳊鰁鳈鰂鲗鰃鳂鰆䲠鰈鲽鰉鳇鰊𬶠鰌䲡鰍鳅鰏鲾鰐鳄鰒鳆鰓鳃鰛鳁鰜鳒鰟鳑鰠鳋鰣鲥鰤𫚕鰥鳏鰧䲢鰨鳎鰩鳐鰭鳍鰮鳁鰱鲢鰲鳌鰳鳓鰵鳘鰶𬶭鰷鲦鰹鲣鰺鲹鰻鳗鰼鳛鰾鳔鱀𬶨鱂鳉鱅鳙鱇𩾌鱈鳕鱉鳖鱒鳟鱔鳝鱖鳜鱗鳞鱘鲟鱚𬶮鱝鲼鱟鲎鱠鲙鱣鳣鱤鳡鱧鳢鱨鲿鱭鲚鱯鳠鱲𫚭鱷鳄鱸鲈鱺鲡鳥鸟鳧凫鳩鸠鳬凫鳲鸤鳳凤鳴鸣鳶鸢鳾䴓鴆鸩鴇鸨鴉鸦鴒鸰鴕鸵鴛鸳鴝鸲鴞鸮
鴟鸱鴣鸪鴦鸯鴨鸭鴯鸸鴰鸹鴴鸻鴷䴕鴻鸿鴿鸽鵁䴔鵂鸺鵃鸼鵏𬷕鵐鹀鵑鹃鵒鹆鵓鹁鵜鹈鵝鹅鵟𫛭鵠鹄鵡鹉鵪鹌鵬鹏鵮鹐鵯鹎鵰雕鵲鹊鵷鹓鵾鹍鶄䴖鶇鸫鶉鹑鶊鹒鶓鹋鶖鹙鶘鹕鶚鹗鶠𬸘鶡鹖鶥鹛鶩鹜鶪䴗鶬鸧鶯莺鶱𬸣鶲鹟鶴鹤鶹鹠鶺鹡鶻鹘鶼鹣鶿鹚鷀鹚鷁鹢鷂鹞鷄鸡鷉䴘鷊鹝鷓鹧鷖鹥鷗鸥鷙鸷鷚鹨鷟𬸦鷥鸶鷦鹪鷫鹔鷭𬸪鷯鹩鷲鹫鷳鹇鷴鹇鷸鹬鷹鹰鷺鹭鷽鸴鸂㶉鸇鹯鸊䴙鸌鹱鸏鹲鸑𬸚鸕鸬鸘鹴鸚鹦鸛鹳鸝鹂鸞鸾鹵卤鹹咸鹺鹾鹼碱鹽盐麗丽麥麦麩麸麪面麫面
麬𤿲麯曲麳𪎌麴曲麵面麼么麽么黃黄黌黉點点黨党黲黪黴霉黶黡黷黩黽黾黿鼋鼂鼌鼉鼍鼕冬鼴鼹齊齐齋斋齎赍齏齑齒齿齔龀齕龁齗龂齘𬹼齙龅齜龇齟龃齠龆齡龄齣出齦龈齧啮齪龊齬龉齮𬺈齯𫠜齲龋齶腭齷龌齼𬺓龍龙龎厐龐庞龑䶮龔龚龕龛龜龟鿁䜤鿓鿒𠁞𠀾𠗣㓆𡃕𠴛𡅏𠲥𡑍𫭼𡑭𡋗𡓾𡋀𡔖𡍣𡞵㛟𡠹㛿𡢃㛠𡮉𡭜𡮣𡭬𡳳𡳃𡻕岁𡾱㟜𢣚𢘝𢶫𢫞𢹿𢬦𣈶暅𣙎㭣𣞻𣘓𣠩𣞎𣠲𣑶𣯶毶𣾷㳢𤁣𣺽𤅶𣷷𤓩𤊰𤪺㻘𤫩㻏𤳸𤳄𥊝𥅿𥌃𥅘𥕥𥐰𥖅𥐯𥗽𬒗𥢢䅪𥸠𥮋𥼽𥹥𦘧𡳒𦣎𦟗𦪙䑽𧜗䘞𧜵䙊
𧝞䘛𧟀𧝧𧩙䜥𧵳䞌𧶧䞎𨊰䢀𨊸䢁𨋢䢂𨤻𨤰𨦫䦀𨧀𬭊𨧜䦁𨨏𬭛𨭆𬭶𨭎𬭳𨯅䥿𩞯䭪𩠴𩠠𩣑䯃𩶘䲞𰻞𰻝`;
const HAN_MAP = new Map(HAN_PAIRS.match(/[^\n]{2}/gu).map((pair) => Array.from(pair)));
const simpleHan = (value) => value.replace(/\p{Script=Han}/gu, (ch) => HAN_MAP.get(ch) ?? ch);
const artistKey = (value) => foldKana(foldLatin(simpleHan(trim(value).normalize("NFKC"))))
  .toLowerCase().replace(/[\p{P}\p{Z}\s+]/gu, "");
const artistList = (value) => typeof value === "string"
  ? value.split(/[,，、;；/&＋+]|\s+(?:and|x|feat\.?)\s+/i).map(trim).filter(Boolean)
  : Array.isArray(value) ? value.map(trim).filter(Boolean) : [];

function artistAliases(name, extra = "", phonetic = false) {
  const value = name.normalize("NFKC").trim();
  const aliases = [value, extra];
  const bracket = value.match(/^(.+?)\s*\(([^()]+)\)$/u);
  if (bracket) aliases.push(bracket[1], bracket[2]);
  const mixed = value.match(/^(\p{Script=Han}{2,})\s*([A-Za-z][A-Za-z. _-]{2,})$/u);
  if (mixed) aliases.push(mixed[1], mixed[2]);
  if (phonetic) aliases.push(...aliases.map(romanized));
  return new Set(aliases.map(artistKey).filter(Boolean));
}

function artistEvidence(left, right, extras = [], phonetic = false) {
  if (left.length === right.length && left.map(artistKey).sort().join("|") === right.map(artistKey).sort().join("|")) return "exact";
  const a = left.map((name, i) => artistAliases(name, extras[i], phonetic));
  const b = right.map((name) => artistAliases(name, "", phonetic));
  // A bipartite match prevents one broad alias from satisfying two collaborators.
  const assigned = new Map();
  function assign(i, seen) {
    for (const [j, options] of b.entries()) {
      if (seen.has(j) || ![...a[i]].some((name) => options.has(name))) continue;
      seen.add(j);
      if (!assigned.has(j) || assign(assigned.get(j), seen)) {
        assigned.set(j, i);
        return true;
      }
    }
    return false;
  }
  for (let i = 0; i < a.length; i++) assign(i, new Set());
  if (a.length && a.length === b.length && assigned.size === a.length) return "alias";
  return assigned.size ? "partial" : "none";
}

const VERSION = /(?:\bd\.?j(?:\b|(?=[a-z]))|remix|\bmix\b|slowed|sped[\s-]*up|nightcore|\d+(?:\.\d+)?\s*[x×](?![a-z])|节奏|節奏|电摇|電搖|咚鼓|变速|變速|加速|降速|慢速|混音|现场|現場|\blive\b|翻唱|\bcover\b|伴奏|instrumental|acoustic|remaster|\bdemo\b)/iu;

export function splitTitle(value) {
  const title = trim(value).normalize("NFKC").replace(/[–—−]/g, "-").replace(/\s+/g, " ");
  const modifiers = [];
  let base = title;
  for (let depth = 0; depth < 4; depth++) {
    const bracket = base.match(/^(.*?)\s*[([]([^()[\]]+)[)\]]$/u);
    const dash = base.match(/^(.*?)\s*[-·]\s*(.+)$/u);
    const inline = base.match(/^(.+?)(\s*(?:d\.?j\s*[^-()]{0,16}版|(?:节奏|節奏|电摇|電搖|咚鼓|变速|變速|加速|降速|慢速)版|\s+(?:remix|mix|slowed|sped[\s-]*up)|\s+\d+(?:\.\d+)?\s*[x×]))$/iu);
    const part = [bracket, dash, inline, trailingEdition(base)].find((match) =>
      match && match[1].trim() && (VERSION.test(match[2]) || hasInternationalEdition(match[2])));
    if (!part) break;
    modifiers.unshift(part[2].trim().toLowerCase());
    base = part[1].trim();
  }
  const suffix = modifiers.join(" ");
  const speed = suffix.match(/(\d+(?:\.\d+)?)\s*[x×]/i)?.[1];
  const variants = [
    [/节奏|節奏/, "rhythm"], [/电摇|電搖/, "electro"], [/咚鼓/, "drum"],
    [/slowed|降速|慢速/, "slowed"], [/sped[\s-]*up|加速/, "sped"],
    [/夜核|nightcore/, "nightcore"], [/变速|變速/, "speed"], [/现场|現場|\blive\b/, "live"],
    [/翻唱|\bcover\b/, "cover"], [/伴奏|instrumental/, "instrumental"],
    [/acoustic/, "acoustic"], [/remaster/, "remaster"], [/\bdemo\b/, "demo"],
    ...internationalEditions.filter(([, variant]) => variant !== "mix"),
  ].filter(([pattern]) => pattern.test(suffix)).map(([, variant]) => variant);
  const mix = internationalEditions.some(([pattern, variant]) => variant === "mix" && pattern.test(suffix)) || /d\.?j|remix|\bmix\b|混音/.test(suffix);
  // With a named subgenre, DJ is descriptive. Keep named remixers separately.
  if (mix && !variants.length && !speed) variants.push("mix");
  const unlocalizedSuffix = internationalEditions.reduce((rest, [pattern]) => rest.replace(new RegExp(pattern.source, "giu"), ""), suffix);
  const author = artistKey(unlocalizedSuffix.replace(/d\.?j|remix|\bmix\b|混音|版本?|版|节奏|節奏|电摇|電搖|咚鼓|slowed|sped[\s-]*up|nightcore|\d+(?:\.\d+)?\s*[x×]|加速|降速|慢速|变速|變速|现场|現場|\blive\b|翻唱|\bcover\b|伴奏|instrumental|acoustic|remastered?|\bdemo\b|\bversion\b/gi, ""));
  if (speed) variants.push("rate:" + Number(speed));
  return { base, suffix, author, version: [...new Set(variants)].sort().join("|"), normalized: title };
}

function titleAliases(title, explicit = "") {
  const base = splitTitle(title).base;
  const names = [base, splitTitle(explicit).base];
  const bracket = base.match(/^(.+?)\s*\(([^()]+)\)$/u);
  const scripts = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cyrillic}]/u;
  if (bracket && scripts.test(bracket[1]) !== scripts.test(bracket[2])
    && !/^(?:feat(?:uring)?|ft|with)\.?\s/iu.test(bracket[2])) names.push(bracket[1], bracket[2]);
  return names.filter(Boolean);
}

function kanaReadingNames(base) {
  const bracket = base.match(/^(.+?)\s*\(([\p{Script=Hiragana}\p{Script=Katakana}ー\s]+)\)$/u);
  return bracket && /\p{Script=Han}/u.test(bracket[1]) ? [bracket[1], bracket[2]] : [];
}

function sameTitle(left, right, useRomanized = false) {
  const keys = (values) => new Set((useRomanized ? [...values, ...values.map(romanized)] : values).map(artistKey).filter(Boolean));
  const a = keys(left), b = keys(right);
  return [...a].some((value) => b.has(value));
}

export function releaseMixerCredit(track, edition = splitTitle(track.title)) {
  if (!edition.version || !/^d\.?j/i.test(edition.suffix)) return "";
  const release = splitTitle(track.album);
  if (release.version !== "mix" || !release.author || !/^d\.?j/i.test(release.suffix)
      || artistKey(release.base) !== artistKey(edition.base)) return "";
  const credit = artistKey(release.suffix.replace(/版本?$/u, ""));
  const artists = artistList(track.artists);
  return artists.length > 1 && artists.some((name) => artistAliases(name).has(credit)) ? credit : "";
}

export function classifyTrack(track, candidate) {
  const expected = splitTitle(track.title), found = splitTitle(candidate.title);
  const exactTitle = artistKey(expected.normalized) === artistKey(found.normalized) && !!expected.normalized;
  const expectedNames = titleAliases(track.title, track.aliases?.title);
  const foundNames = titleAliases(candidate.title);
  const sameBase = sameTitle(expectedNames, foundNames);
  const transliteratedTitle = !sameBase && sameTitle(
    [...expectedNames, ...kanaReadingNames(expected.base)], [...foundNames, ...kanaReadingNames(found.base)], true);
  const sameVersion = expected.version === found.version;
  const sameAuthor = expected.author === found.author;
  const genericMix = (part) => /\bd\.?j/i.test(part.suffix) ? "dj"
    : /remix/i.test(part.suffix) || internationalEditions.some(([pattern, key]) => key === "mix" && pattern.test(part.suffix)) ? "remix" : "mix";
  const unclearGenericMix = sameVersion && expected.version === "mix" && !expected.author && !found.author
    && genericMix(expected) !== genericMix(found);
  const trackArtists = artistList(track.artists), foundArtists = artistList(candidate.artists);
  const explicitArtists = track.aliases?.artists ?? [];
  const delta = Math.abs(track.durationMs - candidate.durationMs);
  const album = !!artistKey(track.album) && artistKey(track.album) === artistKey(candidate.album);
  let artist = artistEvidence(trackArtists, foundArtists, explicitArtists);
  if (artist === "partial" && sameAuthor && sameVersion) {
    let performers = trackArtists.filter((name) => !artistAliases(name).has(found.author));
    // Some catalogs list the vocalist only and credit the DJ in the release
    // title. Require the same named release, exact edition, and tight timing.
    if (performers.length === trackArtists.length && album && exactTitle && delta <= 1000) {
      const credit = releaseMixerCredit(track, expected);
      if (credit) performers = trackArtists.filter((name) => !artistAliases(name).has(credit));
    }
    if (performers.length === trackArtists.length - 1 && ["exact", "alias"].includes(artistEvidence(performers, foundArtists))) artist = "alias";
  }
  const transliteratedArtist = (artist === "partial" || artist === "none")
    && artistEvidence(trackArtists, foundArtists, explicitArtists, true) === "alias";
  const reasons = [];
  if (!sameBase && !transliteratedTitle) reasons.push("title-mismatch");
  if (!sameVersion || (expected.author && found.author && !sameAuthor)) reasons.push("version-mismatch");
  else if (!sameAuthor) reasons.push("remixer-unverified");
  else if (unclearGenericMix) reasons.push("version-name-unverified");
  if (artist === "none" && !transliteratedArtist) reasons.push("artist-mismatch");
  if (artist === "partial" && !transliteratedArtist) reasons.push("collaborators-unverified");
  if (transliteratedTitle || transliteratedArtist) reasons.push("transliteration-unverified");
  if (!Number.isFinite(delta) || delta > (exactTitle ? 3000 : 2200)) reasons.push("duration-mismatch");
  const auto = reasons.length === 0 && (artist === "exact" || artist === "alias");
  // A missing remix marker or conflicting named remixer is never a timed candidate.
  const uncertainRemixer = sameVersion && !sameAuthor && (!expected.author || !found.author);
  const review = !auto && (sameBase || transliteratedTitle) && sameVersion
    && (sameAuthor || (uncertainRemixer && artist === "exact" && delta <= 1500))
    && (artist !== "none" || transliteratedArtist) && Number.isFinite(delta)
    && delta <= (transliteratedTitle || transliteratedArtist ? 2200 : 5000);
  const score = Math.max(0, (exactTitle ? 34 : sameBase ? 28 : transliteratedTitle ? 17 : 0) + (sameVersion && sameAuthor ? 24 : 0)
    + (transliteratedArtist ? 15 : ({ exact: 27, alias: 24, partial: 13, none: 0 })[artist])
    + (Number.isFinite(delta) ? Math.max(0, 15 - Math.round(delta / 300)) : 0) + (album ? 3 : 0));
  return { auto, review, score: Math.min(100, score), delta: Number.isFinite(delta) ? Math.round(delta) : null, reasons, version: found.suffix };
}

export function matchTrack(track, candidate) {
  return classifyTrack(track, candidate).auto;
}

export function rankedMatches(track, candidates) {
  return candidates.map((candidate) => ({ candidate, match: classifyTrack(track, candidate) }))
    .filter(({ match }) => match.auto).sort((a, b) => b.match.score - a.match.score || a.match.delta - b.match.delta)
    .map(({ candidate }) => candidate);
}

export function searchRounds(track) {
  const { base, suffix } = splitTitle(track.title);
  const artists = artistList(track.artists);
  const artistBrackets = (name) => name.normalize("NFKC").match(/^(.+?)\s*\(([^()]+)\)$/u);
  const aliases = artists.map((name) => {
    const match = artistBrackets(name);
    return match?.[1]?.trim() ?? name.match(/^(\p{Script=Han}{2,})[A-Za-z][A-Za-z. _-]{2,}$/u)?.[1] ?? name;
  });
  const accentFold = (value) => foldLatin(simpleHan(value));
  const kanaReading = kanaReadingNames(base)[1];
  const alternate = trim(track.aliases?.title) || titleAliases(track.title).slice(1).at(-1)
    || kanaReading || romanized(base) || accentFold(base);
  const alternates = aliases.map((artist, index) => trim(track.aliases?.artists?.[index])
    || artistBrackets(artists[index])?.[2].trim() || romanized(artist) || accentFold(artist));
  return [
    { title: track.title, artists, broad: false },
    { title: simpleHan(suffix ? base + " " + suffix : base), artists: aliases.map(simpleHan), broad: false },
    { title: splitTitle(alternate).base, artists: alternates, broad: true },
  ];
}

const validText = (text) => /[\p{L}\p{N}]/u.test(text);
const xmlText = (text) => text.toWellFormed()
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
  .replace(/[&<>]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char]);

const CREDIT_LABEL = /^(?:[[(【（]\s*)?(?:作[词詞曲]|词曲|詞曲|编曲|編曲|词|詞|曲|原[唱词曲]|演唱|翻唱|制[作片](?:人|统筹|統籌|公司|团队|團隊)?|[监監]制|D\.?J\s*(?:制作|製作|混音|編曲|编曲)|混音(?:师|師|工程师)?|混[录錄]|重混|母[带帶](?:后期|後期|工程师)?|录音(?:师|師|室|棚|工程师)?|錄音(?:師|室|棚)?|配唱(?:制作人)?|和[声聲](?:编写|編寫|制作|製作)?|人声编辑|吉他|贝斯|鼓手|乐器|弦乐(?:编写)?|封面(?:设计)?|音频编辑|音[樂乐](?:企划|企劃|监制)|企划|企劃|统筹|統籌|宣发|宣發|出品(?:方|人|公司)?|[发發]行(?:方|公司|代理)?|厂牌|廠牌|版权(?:代理|提供|归属)?|版權(?:代理|提供|歸屬)?|词曲\s*(?:OP|SP)|(?:词|曲)\s*(?:OP|SP)|OP|SP|LRC(?:\s*by)?|歌词(?:制作|製作|编辑|編輯|上传|上傳|提供|贡献|貢獻)(?:者)?|上传者|上傳者)\s*(?:[\])】）]\s*)?[:：]\s*(\S.*)$/iu;
const NOTICE_TEXT = /^(?:未经(?:著作权人|版权方|许可|授权|許可|授權|许可方|权利人).{0,100}(?:不得|禁止|请勿|严禁).{0,40}|本(?:歌曲|作品|音频|音樂|音乐|音源).{0,75}(?:版权归|版權歸|未经授权|授权使用|独家版权|原声著作权)|(?:歌曲版权|词曲版权|版权所有|版權所有|copyright\b|all rights reserved\b).{0,100}|(?:请|欢迎)(?:在|前往|关注|下载|使用).{0,46}(?:酷狗|网易云|QQ音乐|酷我|汽水音乐|音乐平台|官方账号).{0,70}|(?:本歌词|歌词内容).{0,45}(?:仅供|由.{1,30}提供|不代表|自动生成).{0,50}|(?:Lyrics\s+(?:uploaded|provided|synced)\s+by|Powered\s+by\s+(?:LRCLIB|NetEase|KuGou|QQ Music)).{0,100})[。.!！]?$/iu;
const PLACEHOLDER = /^(?:[\[【(（]\s*)?(?:n\/?a|no lyrics(?: available)?|null|undefined|加载中|暂无歌词|暫無歌詞|歌词加载中|歌词正在制作|instrumental|(?:此歌曲为没有填词的)?纯音乐|純音樂)(?:\s*[，。,!.！]?\s*(?:请欣赏|請欣賞))?\s*[\]】)）]?$/iu;

export function cleanLyrics(lines, durationMs, { structuredCredits = [] } = {}) {
  const kept = [], credits = structuredCredits.filter((item) => typeof item === "string").slice(0, 30);
  const sorted = [...lines].filter((line) => typeof line.text === "string")
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  const timed = sorted.some((line) => Number.isInteger(line.start));
  const seen = new Set();
  let removed = 0;
  for (const [i, line] of sorted.entries()) {
    const raw = line.text.replace(/[\u200B\uFEFF]/g, "").trim();
    const text = raw.replace(/^\[(?:\d+[:.,]){1,2}\d+\]\s*/u, "");
    const normalized = text.normalize("NFKC");
    const englishOrLocalizedLabel = normalized.match(internationalCredit);
    const label = normalized.match(CREDIT_LABEL) ?? englishOrLocalizedLabel;
    const edge = timed ? line.start <= Math.min(38_000, durationMs * .19)
      || line.start >= Math.max(durationMs * .78, durationMs - 21_000) : i < 5 || i >= sorted.length - 4;
    // Mid-song credits need a compact attribution or a production label. Vocal
    // cues (合/和声/念白/戏腔) without a production role are left alone.
    const credit = label && (edge || (!englishOrLocalizedLabel
      && /词曲|版权所有|录音|母带|出品|发行|混音|制作|上传|歌词|^(OP|SP)/iu.test(label[0])
      && label[1].length <= 76 && !/[。！？!?:：]/u.test(label[1])));
    const duplicate = timed && JSON.stringify([line.start, line.end, text, line.words ?? null]);
    if (!validText(text) || PLACEHOLDER.test(text) || NOTICE_TEXT.test(text) || internationalNotice.test(text)
      || internationalPlaceholder.test(text) || credit || (duplicate && seen.has(duplicate))) {
      if (credit && credits.length < 40) credits.push(text.slice(0, 160));
      removed++;
      continue;
    }
    if (duplicate) seen.add(duplicate);
    kept.push({ ...line, text });
  }
  return { lines: kept, credits: [...new Set(credits)], removed };
}

export function plainLyrics(input) {
  return typeof input === "string" && input.length <= 500_000
    ? input.split(/\r?\n/).map((text) => ({ text })) : [];
}

export function parseLrc(input, durationMs) {
  if (typeof input !== "string" || input.length > 500_000) return [];
  const offset = Number(input.match(/^\[offset:\s*([+-]?\d+)\s*\]/im)?.[1] ?? 0);
  const stamp = /\[(\d{1,3}):([0-5]?\d)(?:[.:](\d{1,3}))?\]/g;
  const byTime = new Map();
  for (const line of input.split(/\r?\n/)) {
    const lead = line.trim().match(/^(?:\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\])+/)?.[0];
    if (!lead) continue;
    const text = line.trim().slice(lead.length).trim();
    const skip = !validText(text) || /^(?:纯音乐|純音樂|此歌曲为没有填词的纯音乐|instrumental)\s*[，。,!.！]?(?:请欣赏|請欣賞)?$/i.test(text);
    for (const match of lead.matchAll(stamp)) {
      const start = Math.max(0, Number(match[1]) * 60_000 + Number(match[2]) * 1000
        + Number((match[3] ?? "").padEnd(3, "0")) + offset);
      if (start >= durationMs) continue;
      if (!byTime.has(start)) byTime.set(start, new Set());
      if (!skip) byTime.get(start).add(text);
    }
  }
  const entries = [...byTime].sort(([a], [b]) => a - b);
  return entries.flatMap(([start, texts], i) => [...texts].map((text) =>
    ({ start, end: entries[i + 1]?.[0] ?? Math.min(durationMs, start + 4500), text })));
}

// YRC uses absolute starts, KRC offsets from the line, and QRC places absolute
// timestamps after each token. A malformed word line falls back to line timing.
export function parseWordLyrics(input, format, durationMs) {
  if (typeof input !== "string" || input.length > 500_000) return [];
  const offset = format === "krc" ? Number(input.match(/^\[offset:\s*([+-]?\d+)\s*\]/im)?.[1] ?? 0) : 0;
  const lines = [];
  for (const raw of input.split(/\r?\n/)) {
    const header = raw.trimStart().match(/^\[(\d+),(\d+)\](.*)$/);
    if (!header) continue;
    const rawStart = Number(header[1]) + offset;
    const start = Math.max(0, rawStart);
    const end = Math.min(durationMs, rawStart + Number(header[2]));
    if (end <= start || start >= durationMs) continue;
    const body = header[3];
    const tag = format === "krc" ? /<(\d+),(\d+),\d+>/g
      : format === "qrc" ? /\((\d+),(\d+)\)/g : /\((\d+),(\d+),\d+\)/g;
    const marks = [...body.matchAll(tag)];
    const words = [];
    let previous = start;
    let safe = marks.length > 0 && (format === "qrc"
      ? body.slice(marks.at(-1).index + marks.at(-1)[0].length).trim() === ""
      : body.slice(0, marks[0].index).trim() === "");
    for (let i = 0; i < marks.length; i++) {
      const mark = marks[i];
      const text = format === "qrc"
        ? body.slice(i ? marks[i - 1].index + marks[i - 1][0].length : 0, mark.index)
        : body.slice(mark.index + mark[0].length, marks[i + 1]?.index);
      if (!text) continue;
      const at = Number(mark[1]) + (format === "krc" ? rawStart : offset);
      const finish = Math.min(end, at + Number(mark[2]));
      if (at < start || at < previous || finish <= at || at + Number(mark[2]) > end + 350) safe = false;
      previous = at;
      words.push({ start: at, end: finish, text });
    }
    const text = body.replace(tag, "").trim();
    if (validText(text)) lines.push({ start, end, text, ...(safe && words.length ? { words } : {}) });
  }
  return lines.sort((a, b) => a.start - b.start);
}

function clock(ms) {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor(ms / 1000) % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
}

export function toTtml(lines, durationMs, metadata = {}) {
  const validTime = ({ start, end }) => Number.isInteger(start) && Number.isInteger(end)
    && start >= 0 && end <= durationMs && end > start;
  const sanitized = cleanLyrics(lines, durationMs, metadata);
  const staticOnly = !sanitized.lines.some((line) => line.start !== undefined);
  const clean = sanitized.lines.filter((line) => staticOnly || validTime(line));
  if (clean.length < 2) return null;
  const timedWords = (line) => Array.isArray(line.words) && line.words.length > 1
    && line.words.every((word, i) => validTime(word) && word.start >= line.start && word.end <= line.end
      && (!i || word.start >= line.words[i - 1].start) && typeof word.text === "string");
  const timing = staticOnly ? "None" : clean.filter(timedWords).length >= Math.max(2, Math.ceil(clean.length / 2)) ? "Word" : "Line";
  const paragraphs = clean.map((line, i) => {
    const content = timing === "Word" && timedWords(line) ? line.words.map((word) => {
      const gap = /^\s+/.test(word.text) ? " " : "";
      const after = /\s+$/.test(word.text) ? " " : "";
      return `${gap}<span begin="${clock(word.start)}" end="${clock(word.end)}">${xmlText(word.text.trim())}</span>${after}`;
    }).join("") : xmlText(line.text);
    const when = staticOnly ? "" : ` begin="${clock(line.start)}" end="${clock(line.end)}"`;
    return `<p itunes:key="L${i + 1}"${when}>${content}</p>`;
  }).join("\n");
  return {
    timing,
    ttml: `<tt xmlns="http://www.w3.org/ns/ttml" xmlns:itunes="http://music.apple.com/lyric-ttml-internal" itunes:timing="${timing}"><body><div>\n${paragraphs}\n</div></body></tt>`,
    lines: clean.length,
    credits: sanitized.credits,
    removed: sanitized.removed,
    fingerprints: [...new Set(clean.map(({ text }) => artistKey(text)).filter((text) => text.length >= 6))].slice(0, 24)
      .map((text) => [...text].reduce((hash, ch) => Math.imul(hash ^ ch.codePointAt(0), 16777619), 2166136261) >>> 0),
  };
}

export async function getJson(base, params, signal, init = {}) {
  const url = new URL(base);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const response = await fetch(url, { ...init, signal, credentials: "omit", redirect: "error" });
  if (!response.ok) {
    const error = Error(`HTTP ${response.status}`);
    error.status = response.status;
    const retry = response.headers.get("Retry-After");
    const seconds = retry?.trim() && Number(retry);
    const wait = typeof seconds === "number" && Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retry ?? "") - Date.now();
    error.retryMs = (Number.isFinite(wait) ? Math.max(1000, wait) : 30_000) + 500;
    throw error;
  }
  const reader = response.body?.getReader();
  if (!reader) throw new LyricsParseError("Missing JSON response body");
  const decoder = new TextDecoder();
  let bytes = 0, text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 2_000_000) {
        void reader.cancel().catch(() => {});
        throw new LyricsParseError("Oversize response");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

export const RANK = { None: 0, Line: 1, Word: 2 };
export const MODES = ["original", "quality", "third-party"];
export function candidateSummary(song, match) {
  return { id: String(song.id), title: song.title, artists: artistList(song.artists), durationMs: song.durationMs,
    album: song.album, ...match };
}

export function sourceState(error, signal) {
  if (signal.aborted || error?.name === "TimeoutError") return "timeout";
  if (error?.status === 429) return "rate-limited";
  if (error instanceof SyntaxError || error?.name === "LyricsParseError") return "parse-error";
  return "unavailable";
}

export class LyricsParseError extends Error {
  name = "LyricsParseError";
}

export async function searchProvider(provider, track, signal, { catalog, read, manual = false }) {
  const candidates = new Map(), attempts = [];
  const choices = [];
  let failure;
  let hasMatch = false;
  const edition = splitTitle(track.title);
  const exactAlbum = artistKey(track.album);
  const rounds = searchRounds(track);
  const searches = new Set(), checked = new Set();
  for (const [index, query] of rounds.entries()) {
    if (signal.aborted) break;
    const key = JSON.stringify([query.title, query.artists]);
    if (searches.has(key)) continue;
    searches.add(key);
    let songs;
    try {
      songs = await catalog(query, signal);
      attempts.push({ round: index + 1, candidates: songs.length });
    } catch (error) {
      failure = sourceState(error, signal);
      attempts.push({ round: index + 1, state: failure, detail: String(error.message).slice(0, 96) });
      if (signal.aborted || error?.status === 429) break;
      continue;
    }
    const rows = songs.filter((song) => song?.id != null).map((song) => {
      const match = classifyTrack(track, song);
      if (song.unverified) {
        match.auto = match.review = false;
        match.reasons.push("source-unverified");
      }
      return { song, match };
    }).sort((a, b) => Number(b.match.auto) - Number(a.match.auto)
      || Number(b.match.review) - Number(a.match.review) || b.match.score - a.match.score);
    // Retain high-ranked rejects for diagnostics without fetching wrong recordings.
    for (const { song, match } of rows.slice(0, 8)) {
      const id = String(song.id);
      if (!candidates.has(id)) candidates.set(id, { ...candidateSummary(song, match), round: index + 1 });
    }
    hasMatch ||= rows.some(({ match }) => match.auto || match.review);
    const eligible = rows.filter(({ song, match }) => !checked.has(String(song.id)) && (match.auto || (manual && match.review)))
      .slice(0, manual ? 3 : 2);
    for (const { song, match } of eligible) {
      if (signal.aborted) break;
      const id = String(song.id);
      checked.add(id);
      const report = candidates.get(id);
      try {
        const converted = await read(song, signal);
        if (report) report.lyrics = converted?.timing ?? "no-lyrics";
        if (!converted) continue;
        const exactTextEdition = match.auto && match.delta <= 1000 && exactAlbum
          && exactAlbum === artistKey(song.album)
          && artistKey(edition.normalized) === artistKey(splitTitle(song.title).normalized);
        if (converted.timing === "None" && edition.version && !manual && !exactTextEdition) {
          if (report) report.lyrics = "untimed-version";
          continue;
        }
        choices.push({ ...converted, provider, id, match: candidateSummary(song, match) });
        if (match.auto && converted.timing === "Word" && !manual) break;
      } catch (error) {
        failure = sourceState(error, signal);
        if (report) report.lyrics = failure;
      }
    }
    if (!manual && choices.some((entry) => entry.match.auto && entry.timing !== "None")) break;
    if (manual && choices.length >= 3) break;
  }
  const automatic = choices.some((entry) => entry.match.auto);
  const state = automatic ? "matched" : choices.length ? "review" : signal.aborted ? "timeout"
    : failure ?? (hasMatch ? "no-lyrics" : candidates.size ? "no-match" : "no-lyrics");
  if (!manual) choices.sort((a, b) => RANK[b.timing] - RANK[a.timing] || b.match.score - a.match.score);
  return { state, attempts, candidates: [...candidates.values()].slice(0, 18), choices: choices.slice(0, 4) };
}

const lrclibCooldown = new Map();
export async function searchLrclib(track, signal, manual = false) {
  return searchProvider("lrclib", track, signal, {
    manual,
    catalog: async (query, signal) => {
      const endpoint = "https://lrclib.net/api/search";
      if (Date.now() < (lrclibCooldown.get(endpoint) ?? 0)) {
        const error = new Error("LRCLIB Retry-After");
        error.status = 429;
        throw error;
      }
      let songs;
      try {
        songs = await getJson(endpoint, query.broad ? { q: query.title + " " + (query.artists[0] ?? "") }
          : { track_name: query.title, artist_name: query.artists[0] }, signal,
        { headers: { "Lrclib-Client": "Spicy Lyrics Plus/0.5.0 (https://github.com/luolisen/spicy-lyrics-plus)" } });
      } catch (error) {
        if (error.status === 429) lrclibCooldown.set(endpoint, Date.now() + error.retryMs);
        throw error;
      }
      if (!Array.isArray(songs)) throw new LyricsParseError("Unexpected LRCLIB response");
      return songs.map((song) => ({
        title: song.trackName, artists: song.artistName, durationMs: Number(song.duration) * 1000,
        album: song.albumName, instrumental: song.instrumental, lyric: song.syncedLyrics, plain: song.plainLyrics, id: song.id,
      }));
    },
    read: (song) => {
      if (song.instrumental) return null;
      const result = toTtml(parseLrc(song.lyric, track.durationMs), track.durationMs)
        ?? toTtml(plainLyrics(song.plain), track.durationMs);
      if (!result && (trim(song.lyric) || trim(song.plain))) throw new LyricsParseError("Unusable LRCLIB timing or text");
      return result;
    },
  });
}

export function validResult(result) {
  return result && PROVIDERS.has(result.provider) && Object.hasOwn(RANK, result.timing)
    && typeof result.ttml === "string" && result.ttml.length < 450_000
    && result.ttml.startsWith("<tt ") && result.ttml.endsWith("</tt>")
    && Number.isInteger(result.lines) && result.lines >= 2;
}

export function chooseResult(results, mode = "quality", priority = [...PROVIDERS], minimumRank = 0) {
  const eligible = results.filter((result) => validResult(result) && result.match?.auto !== false && RANK[result.timing] >= minimumRank);
  const order = (provider) => priority.includes(provider) ? priority.indexOf(provider) : priority.length;
  const harmony = new Map(eligible.map((result) => [result, eligible.some((other) =>
    other.provider !== result.provider && (result.fingerprints ?? []).filter((part) => other.fingerprints?.includes(part)).length >= 3) ? 4 : 0]));
  const quality = (result) => (result.match?.score ?? 100) + harmony.get(result);
  return eligible.sort((a, b) => {
    if (mode === "third-party") return order(a.provider) - order(b.provider) || RANK[b.timing] - RANK[a.timing] || quality(b) - quality(a);
    return RANK[b.timing] - RANK[a.timing] || quality(b) - quality(a) || order(a.provider) - order(b.provider);
  })[0] ?? null;
}

export function autoPolicy(native, mode, pinned = false) {
  if (native.state === "no-lyrics") return { allowed: true, minimum: 0 };
  const established = native.state === "native" && PROVIDER_LABELS.includes(native.source) && Object.hasOwn(RANK, native.timing);
  if (!established) return { allowed: false };
  if (pinned || mode === "third-party") return { allowed: true, minimum: 0 };
  if (mode === "quality" && native.timing !== "Word") return { allowed: true, minimum: RANK[native.timing] + 1 };
  return { allowed: false };
}

export function shiftTtml(ttml, durationMs, offset) {
  if (!offset) return ttml;
  const millis = (time) => {
    const [m, s] = time.split(":").map(Number);
    return Math.round((m * 60 + s) * 1000) + offset;
  };
  const range = (start, end) => [Math.max(0, millis(start)), Math.min(durationMs, millis(end))];
  return ttml.replace(/<p (itunes:key="L\d+") begin="([\d:.]+)" end="([\d:.]+)">([^]*?)<\/p>/g,
    (_, key, from, to, body) => {
      const [start, end] = range(from, to);
      if (end <= start) return "";
      const words = body.replace(/<span begin="([\d:.]+)" end="([\d:.]+)">([^]*?)<\/span>/g,
        (_, wordFrom, wordTo, content) => {
          const [wordStart, wordEnd] = range(wordFrom, wordTo);
          return wordEnd > wordStart ? `<span begin="${clock(wordStart)}" end="${clock(wordEnd)}">${content}</span>` : "";
        });
      if (!words.trim()) return "";
      return `<p ${key} begin="${clock(start)}" end="${clock(end)}">${words}</p>`;
    });
}

async function removeStaging(db, uri, staged) {
  const tx = db.transaction(STORE, "readwrite");
  if (await tx.store.get(uri) === staged) await tx.store.delete(uri);
  await tx.done;
}

export async function stageLyrics(db, uri, ttml, refresh) {
  const staged = STAGED + ttml;
  // add() is atomic. A native upload, including an unreadable one, owns its key.
  try {
    await db.add(STORE, staged, uri);
  } catch (error) {
    if (error.name === "ConstraintError") return "manual-local";
    throw error;
  }
  try {
    return await refresh();
  } finally {
    await removeStaging(db, uri, staged);
  }
}


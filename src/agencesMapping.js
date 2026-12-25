// ─── RÉFÉRENTIEL OFFICIEL DES AGENCES, SUCCURSALES, COURTIERS & AGENTS ───────
// Correspondance Code Agence -> Nom, Type (Succursale / Agence / Courtier / Agent Stagiaire / Siège),
// Délégation, Gouvernorat, Chef d'agence et Messagerie.

const RAW_AGENCES = [
  { code: "101", nom: "Place Barcelone", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Wael Dakhlia", messagerie: "dwal1589@cegenat.net" },
  { code: "102", nom: "Bizerte", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Bizerte", chef: "Youssef Salem", messagerie: "symf6027@cegenat.net" },
  { code: "103", nom: "Sousse 1", type: "Succursale", delegation: "Sahel", gouvernorat: "Sousse", chef: "Saoussen Ouerdani", messagerie: "osin1452@cegenat.net" },
  { code: "104", nom: "Sfax 1", type: "Succursale", delegation: "Sfax", gouvernorat: "Sfax", chef: "Slim Ben Said", messagerie: "ssdm1400@cegenat.net" },
  { code: "105", nom: "Bab Bnet", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Amel Souissi", messagerie: "sail1294@cegenat.net" },
  { code: "106", nom: "Kairouan", type: "Succursale", delegation: "Sahel", gouvernorat: "Kairouan", chef: "Nesrine Jaouadi", messagerie: "jnie1369@cegenat.net" },
  { code: "107", nom: "Gabés", type: "Succursale", delegation: "Sfax", gouvernorat: "Gabes", chef: "Naoufel Touati", messagerie: "tnil1316@cegenat.net" },
  { code: "108", nom: "Béja", type: "Succursale", delegation: "Nord ouest", gouvernorat: "Beja", chef: "Med Karim Gharbi", messagerie: "gkim1312@cegenat.net" },
  { code: "109", nom: "Nabeul", type: "Succursale", delegation: "Cap Bon", gouvernorat: "Nabeul", chef: "Amina El bir", messagerie: "bara5999@cegenat.net" },
  { code: "110", nom: "Al Djazira", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Yosr Matmati", messagerie: "myir1355@cegenat.net" },
  { code: "111", nom: "Monastir", type: "Succursale", delegation: "Sahel", gouvernorat: "Monastir", chef: "Bechir Skhiri", messagerie: "sbii6032@cegenat.net" },
  { code: "112", nom: "Jean Jaurès", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Lobna Hidoussi", messagerie: "hlia1720@cegenat.net" },
  { code: "113", nom: "Lafayette", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Wahida Chograni", messagerie: "cwia1202@cegenat.net" },
  { code: "114", nom: "Kef", type: "Succursale", delegation: "Nord ouest", gouvernorat: "Kef", chef: "Chokri Hajji", messagerie: "hcii1200@cegenat.net" },
  { code: "115", nom: "Ariana", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Ariana", chef: "Kais Ben Hmida", messagerie: "hkas1183@cegenat.net" },
  { code: "116", nom: "Bardo", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Tunis", chef: "Med Rached Zayeti", messagerie: "zrid1732@cegenat.net" },
  { code: "117", nom: "Sfax 2", type: "Succursale", delegation: "Sfax", gouvernorat: "Sfax", chef: "Nahid Bahri", messagerie: "bnid1749@cegenat.net" },
  { code: "118", nom: "Sousse 2", type: "Succursale", delegation: "Sahel", gouvernorat: "Sousse", chef: "Jihene Jarboui", messagerie: "jjie1274@cegenat.net" },
  { code: "119", nom: "Ben Arous I", type: "Succursale", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Sahbi Rahal", messagerie: "rsli1715@cegnat.net" },
  { code: "120", nom: "Djerba", type: "Succursale", delegation: "Sud", gouvernorat: "Medenine", chef: "Khlifa Abichou", messagerie: "akua1618@cegenat.net" },
  { code: "121", nom: "Gafsa", type: "Succursale", delegation: "Sud", gouvernorat: "Gafsa", chef: "Hazar Ellamouchi", messagerie: "ehir1244@cegenat.net" },
  { code: "122", nom: "Mourouj", type: "Succursale", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Ahmed Matoussi", messagerie: "maid1333@cegenat.net" },
  { code: "123", nom: "Siliana", type: "Succursale", delegation: "Nord ouest", gouvernorat: "Siliana", chef: "Leila Guizani", messagerie: "glia1279@cegenat.net" },
  { code: "124", nom: "Mahdia", type: "Succursale", delegation: "Sfax", gouvernorat: "Mahdia", chef: "Moez Sfar", messagerie: "smrz1166@cegenat.net" },
  { code: "125", nom: "Kelibia", type: "Succursale", delegation: "Cap Bon", gouvernorat: "Nabeul", chef: "Abdelhamid Abdelwahed", messagerie: "aadd1270@cegenat.net" },
  { code: "126", nom: "Jendouba", type: "Succursale", delegation: "Nord ouest", gouvernorat: "Jendouba", chef: "Sabir Aouadi", messagerie: "asir1412@cegenat.net" },
  { code: "127", nom: "Les Berges du Lac", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Nejib Karoui", messagerie: "knib1217@cegenat.net" },
  { code: "128", nom: "Manar", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Tunis", chef: "Nadia Limam", messagerie: "lnma1426@cegenat.net" },
  { code: "129", nom: "Sekiet Ezzit", type: "Succursale", delegation: "Sfax", gouvernorat: "Sfax", chef: "Adel Jawedi", messagerie: "jail1356@cegenat.net" },
  { code: "130", nom: "Hammam Lif", type: "Succursale", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Mhamed Ben Amor", messagerie: "bmrd1414@cegenat.net" },
  { code: "131", nom: "Hammamet", type: "Succursale", delegation: "Cap Bon", gouvernorat: "Nabeul", chef: "Ghofrane ben darrar", messagerie: "dgre1701@cegenat.net" },
  { code: "132", nom: "M'saken", type: "Succursale", delegation: "Sahel", gouvernorat: "Sousse", chef: "Anis Mrizek", messagerie: "mags1296@cegenat.net" },
  { code: "133", nom: "Zarzis", type: "Succursale", delegation: "Sud", gouvernorat: "Medenine", chef: "Madiha Maraghni", messagerie: "mmia1347@cegenat.net" },
  { code: "134", nom: "Sekiet Edayer", type: "Succursale", delegation: "Sfax", gouvernorat: "Sfax", chef: "Souraya Zarrouk", messagerie: "zska1577@cegenat.net" },
  { code: "135", nom: "Mannouba", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Manouba", chef: "Slimen Akkez", messagerie: "asze6026@cegenat.net" },
  { code: "136", nom: "Enasr", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Ariana", chef: "Soumaya Hadj Ahmed", messagerie: "hsda1685@cegenat.net" },
  { code: "137", nom: "Ben Arous II", type: "Succursale", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Lobna Ismaali", messagerie: "klia1548@cegenat.net" },
  { code: "138", nom: "El menzah", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Ariana", chef: "Imen BelHadj", messagerie: "bijn1280@cegenat.net" },
  { code: "139", nom: "El Kram", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Mustapha Fares", messagerie: "mfas1703@cegenat.net" },
  { code: "140", nom: "Tataouine", type: "Succursale", delegation: "Sud", gouvernorat: "Tataouine", chef: "Tawfik Bouchahwa", messagerie: "btak1752@cegenat.net" },
  { code: "141", nom: "Soukra", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Ariana", chef: "Sameh Abidi", messagerie: "lsih1314@cegenat.net" },
  { code: "142", nom: "Béja II", type: "Succursale", delegation: "Nord ouest", gouvernorat: "Beja", chef: "wahiba Medeni", messagerie: "mwia1235@cegenat.net" },
  { code: "143", nom: "Nabeul II", type: "Succursale", delegation: "Cap Bon", gouvernorat: "Nabeul", chef: "khouloud Hizaoui", messagerie: "khdi1749@cegenat.net" },
  { code: "144", nom: "AG Sousse (Teboulba)", type: "Agence", delegation: "Sahel", gouvernorat: "Mahdia", chef: "Ahmed Laataoui", messagerie: "agent144@cegenat.net" },
  { code: "146", nom: "AG Gabés", type: "Agence", delegation: "Sfax", gouvernorat: "Gabes", chef: "Wiem Touati", messagerie: "aggabes2@cegenat.net" },
  { code: "147", nom: "AG Raoued", type: "Agence", delegation: "Tunis Nord", gouvernorat: "Ariana", chef: "Thouraya Hlel", messagerie: "agnraoed@cegenat.net" },
  { code: "149", nom: "AG El Mourouj 3", type: "Agence", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Rachid Ben Ammar", messagerie: "agmouroj@cegenat.net" },
  { code: "150", nom: "AG Ezzouhour", type: "Agence", delegation: "Tunis Nord", gouvernorat: "Tunis", chef: "Sonia Oueslati", messagerie: "agzouhor@cegenat.net" },
  { code: "151", nom: "AG Sousse Erriadh", type: "Agence", delegation: "Sahel", gouvernorat: "Sousse", chef: "Nabiha Abdallah", messagerie: "agnriadh@cegenat.net" },
  { code: "152", nom: "AG Sahloul sousse2", type: "Agence", delegation: "Sahel", gouvernorat: "Sousse", chef: "Naim Gharsallah", messagerie: "agnsahlo@cegenat.net" },
  { code: "154", nom: "AG Ennaser II", type: "Agence", delegation: "Tunis Nord", gouvernorat: "Ariana", chef: "Med khaled Benzaid", messagerie: "aggnaser@cegenat.net" },
  { code: "155", nom: "AG Sidi hessine", type: "Agence", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Nahla Blibech", messagerie: "agnhssin@cegenat.net" },
  { code: "156", nom: "AG El Ouerdia", type: "Agence", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Myriam Ayari", messagerie: "agnouard@cegenat.net" },
  { code: "157", nom: "AG Manouba", type: "Agence", delegation: "Tunis Nord", gouvernorat: "Manouba", chef: "Houssem Eddine Jendoubi", messagerie: "agmanoba@cegenat.net" },
  { code: "160", nom: "AG chebba", type: "Agence", delegation: "Sfax", gouvernorat: "Mahdia", chef: "Amina Kerkeni", messagerie: "agncheba@cegenat.net" },
  { code: "161", nom: "AG Boumerdés", type: "Agence", delegation: "Sfax", gouvernorat: "Mahdia", chef: "Bessem Haj Mabrouk", messagerie: "agbmerds@cegenat.net" },
  { code: "162", nom: "AG kef", type: "Agence", delegation: "Nord ouest", gouvernorat: "Kef", chef: "Selim Rebaii", messagerie: "agnkefos@cegenat.net" },
  { code: "165", nom: "AG Enfidha", type: "Agence", delegation: "Cap Bon", gouvernorat: "Sousse", chef: "Karim Bekri", messagerie: "agenfida@cegenat.net" },
  { code: "167", nom: "AG Menzel Bourguiba", type: "Agence", delegation: "Tunis Nord", gouvernorat: "Bizerte", chef: "Ines Mejri", messagerie: "agzbourg@cegenat.net" },
  { code: "168", nom: "AG Grombalia", type: "Agence", delegation: "Cap Bon", gouvernorat: "Nabeul", chef: "Amel Saadani", messagerie: "aggrombl@cegenat.net" },
  { code: "169", nom: "Tastour", type: "Succursale", delegation: "Nord ouest", gouvernorat: "Beja", chef: "Firas Boushaki", messagerie: "bfis1721@cegenat.net" },
  { code: "170", nom: "AG TRIGUI", type: "Agence", delegation: "Sfax", gouvernorat: "Sfax", chef: "Ahmed Trigui", messagerie: "agen3sfx@cegenat.net" },
  { code: "171", nom: "AG Ettadhamen", type: "Agence", delegation: "Tunis Nord", gouvernorat: "Tunis", chef: "Tahar Nasri", messagerie: "agntadhm@cegenat.net" },
  { code: "172", nom: "AG Mjez El Bab", type: "Agence", delegation: "Tunis Sud", gouvernorat: "Beja", chef: "Khaled Nasri", messagerie: "agnlfahs@cegenat.net" },
  { code: "173", nom: "AG Ezzahra", type: "Agence", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Imed El Behi", messagerie: "agnzahra@cegenat.net" },
  { code: "176", nom: "AG L'Aouina", type: "Agence", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Takwa Sahnoun", messagerie: "agnsokra@cegenat.net" },
  { code: "179", nom: "AG Gafsa", type: "Agence", delegation: "Sud", gouvernorat: "Gafsa", chef: "Bessem Akremi", messagerie: "agngafsa@cegenat.net" },
  { code: "180", nom: "Zaghouan", type: "Succursale", delegation: "Cap Bon", gouvernorat: "Zagouan", chef: "Bilel laouni", messagerie: "lbil1658@cegenat.net" },
  { code: "181", nom: "AG Kairouan", type: "Agence", delegation: "Sahel", gouvernorat: "Kairouan", chef: "Mounir Chaabani", messagerie: "agen1kr@cegenat.net" },
  { code: "183", nom: "AG Kebili", type: "Agence", delegation: "Sud", gouvernorat: "Kebeli", chef: "Abdallah Ben Arfa", messagerie: "aggenkeb@cegenat.net" },
  { code: "184", nom: "AG Mégrine", type: "Agence", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Elyes Atallah", messagerie: "aggenmeg@cegenat.net" },
  { code: "185", nom: "AG Sfax", type: "Agence", delegation: "Sfax", gouvernorat: "Sfax", chef: "Samira Aissaoui", messagerie: "agensfax@cegenat.net" },
  { code: "186", nom: "AG Sfax I", type: "Agence", delegation: "Sfax", gouvernorat: "Sfax", chef: "Nejib Megudiche", messagerie: "agen2sfx@cegenat.net" },
  { code: "187", nom: "AG Médenine", type: "Agence", delegation: "Sud", gouvernorat: "Medenine", chef: "Nizar Zammouri", messagerie: "agmedn@cegenat.net" },
  { code: "188", nom: "AG Korba", type: "Agence", delegation: "Cap Bon", gouvernorat: "Nabeul", chef: "Haythem Hadded", messagerie: "agkorba2@cegenat.net" },
  { code: "191", nom: "AG Moknine", type: "Agence", delegation: "Sahel", gouvernorat: "Monastir", chef: "Badi Ezzamen El Abed", messagerie: "aggmokni@cegenat.net" },
  { code: "192", nom: "AG Djerba", type: "Agence", delegation: "Sud", gouvernorat: "Medenine", chef: "Nizar Zammouri", messagerie: "agdjerba@cegenat.net" },
  { code: "193", nom: "AG Feriana", type: "Agence", delegation: "Nord ouest", gouvernorat: "Kasserine", chef: "Ezzedine Tlili", messagerie: "agkassr2@cegenat.net" },
  { code: "194", nom: "AG Kasserine", type: "Agence", delegation: "Nord ouest", gouvernorat: "Kasserine", chef: "Wided Tlili", messagerie: "agkassrn@cegenat.net" },
  { code: "195", nom: "AG Tozeur", type: "Agence", delegation: "Sud", gouvernorat: "Tozeur", chef: "Adel Soussi", messagerie: "agntozer@cegenat.net" },
  { code: "196", nom: "AG El-Hamma", type: "Agence", delegation: "Sfax", gouvernorat: "Gabes", chef: "Sana Mesbeh", messagerie: "agngabes@cegenat.net" },
  { code: "198", nom: "AG Fouchana", type: "Agence", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Hanene Mhamdi", messagerie: "agnfouch@cegenat.net" },
  { code: "271", nom: "Laaribi Taieb", type: "courtier", delegation: "tunis centre", gouvernorat: "tunis", chef: "LAARIBI TAIEB", messagerie: "" },
  { code: "272", nom: "INRISE", type: "courtier", delegation: "", gouvernorat: "Tunis", chef: "Taieb Laaribi", messagerie: "camindes@cegenat.net" },
  { code: "273", nom: "Arab African Ins", type: "courtier", delegation: "Tunis Nord", gouvernorat: "tunis nord", chef: "MONCEF MANAI", messagerie: "" },
  { code: "274", nom: "Kare Kamoun", type: "courtier", delegation: "Tunis Nord", gouvernorat: "Tunis", chef: "Zied Kamoun", messagerie: "" },
  { code: "275", nom: "El Amana Selcar", type: "courtier", delegation: "Tunis Nord", gouvernorat: "Tunis", chef: "Amor Bouchiba", messagerie: "amanamdg@cegenat.net" },
  { code: "276", nom: "Ticar", type: "courtier", delegation: "Tunis centre", gouvernorat: "Tunis", chef: "Zoubaier Hachicha", messagerie: "ticar@planet.tn" },
  { code: "277", nom: "ST Tunisie cortage", type: "courtier", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Mohamed Ali Blouza", messagerie: "" },
  { code: "278", nom: "ST Msoscar", type: "courtier", delegation: "Tunis Sud", gouvernorat: "Tunis", chef: "Mohamed Souayah", messagerie: "" },
  { code: "279", nom: "Pro-Assur", type: "courtier", delegation: "Tunis centre", gouvernorat: "tunis", chef: "Adel Chebi", messagerie: "" },
  { code: "280", nom: "ars", type: "courtier", delegation: "", gouvernorat: "tunis", chef: "cyrine hfaied", messagerie: "" },
  { code: "281", nom: "ascor", type: "courtier", delegation: "", gouvernorat: "tunis", chef: "ksia kamel", messagerie: "" },
  { code: "282", nom: "arco", type: "courtier", delegation: "", gouvernorat: "tunis", chef: "skander dabbebi", messagerie: "" },
  { code: "800", nom: "AG Sousse (Kâala Kbira)", type: "Agence", delegation: "Sahel", gouvernorat: "Sousse", chef: "Hamdi Dardour", messagerie: "agenkala@cegenat.net" },
  { code: "801", nom: "Radés", type: "Succursale", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Dhia Montassar", messagerie: "dmar1527@cegenat.net" },
  { code: "804", nom: "AG Ben Gerdaine", type: "Agence", delegation: "Sud", gouvernorat: "Medenine", chef: "Thouraya El Orf", messagerie: "agnbgurd@cegenat.net" },
  { code: "805", nom: "El Mechtel", type: "Succursale", delegation: "Tunis Nord", gouvernorat: "Tunis", chef: "Marwa Mejri", messagerie: "mmia1750@cegenat.net" },
  { code: "807", nom: "Monastir II", type: "Succursale", delegation: "Sahel", gouvernorat: "Monastir", chef: "Ramzi Ganoun", messagerie: "grni1538@cegenat.net" },
  { code: "808", nom: "AG Hammamet", type: "Agence", delegation: "Cap Bon", gouvernorat: "Nabeul", chef: "Hela Mhadhbi", messagerie: "agn2hamt@cegenat.net" },
  { code: "809", nom: "soliman", type: "Succursale", delegation: "Cap Bon", gouvernorat: "Nabeul", chef: "Nadia Ben Chaalia", messagerie: "ncaa1541@cegenat.net" },
  { code: "810", nom: "Zarzis II", type: "Succursale", delegation: "Sud", gouvernorat: "Medenine", chef: "Skander Betaieb", messagerie: "bibr1504@cegenat.net" },
  { code: "811", nom: "El-Jam", type: "Succursale", delegation: "Sfax", gouvernorat: "Mahdia", chef: "Hassen Brahem", messagerie: "bhmn1693@cegenat.net" },
  { code: "813", nom: "AG Ghadimaou", type: "Agence", delegation: "Nord ouest", gouvernorat: "Jendouba", chef: "Lotfi Houachri", messagerie: "agngardi@cegenat.net" },
  { code: "816", nom: "La Goulette", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Amina Bellaouer Dridi", messagerie: "bara1663@cegenat.net" },
  { code: "817", nom: "Sfax V", type: "Succursale", delegation: "Sfax", gouvernorat: "Sfax", chef: "Monem Neji", messagerie: "nmim1371@cegenat.net" },
  { code: "818", nom: "Lac II", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "Tunis", chef: "Ines Soudani", messagerie: "issi1416@cegenat.net" },
  { code: "819", nom: "Med Chawki Ben Amor", type: "Agent Stagiaire", delegation: "Sahel", gouvernorat: "Sousse", chef: "Succursale sousse I", messagerie: "" },
  { code: "821", nom: "AG yasminet", type: "Agence", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Kaouther Seihi", messagerie: "agyasmnt@cegenat.net" },
  { code: "822", nom: "AG sousse", type: "Agence", delegation: "Sahel", gouvernorat: "Sousse", chef: "Med Ali Laajimi", messagerie: "agsouss2@cegenat.net" },
  { code: "823", nom: "AG bardo", type: "Agence", delegation: "Tunis nord", gouvernorat: "Manouba", chef: "Skander ben Aissa", messagerie: "aggbardo@cegenat.net" },
  { code: "824", nom: "AG el kadra", type: "Agence", delegation: "Tunis nord", gouvernorat: "Ariana", chef: "Affef Mnafeg", messagerie: "agckadra@cegenat.net" },
  { code: "827", nom: "Gabes II", type: "Succursale", delegation: "Sfax", gouvernorat: "Gabes", chef: "halima ben ahmed", messagerie: "haad1838@cegenat.net" },
  { code: "830", nom: "AG ain zaghouan", type: "Agence", delegation: "Tunis Sud", gouvernorat: "Tunis", chef: "Emna Ayari", messagerie: "againzag@cegenat.net" },
  { code: "831", nom: "Nourhene Akermi", type: "Agent Stagiaire", delegation: "Tunis centre", gouvernorat: "Tunis", chef: "Succursale la goulette", messagerie: "" },
  { code: "832", nom: "La Marsa", type: "Succursale", delegation: "Tunis Centre", gouvernorat: "tunis", chef: "Hend Ghezaoui", messagerie: "ghid1508@cegenat.net" },
  { code: "833", nom: "STDAB", type: "courtier", delegation: "Tunis Sud", gouvernorat: "", chef: "", messagerie: "" },
  { code: "834", nom: "Ines Derbel", type: "Agent Stagiaire", delegation: "sfax", gouvernorat: "", chef: "succursale sfaxII", messagerie: "" },
  { code: "835", nom: "AG mutuelle ville", type: "Agence", delegation: "Tunis Nord", gouvernorat: "Tunis", chef: "Sonia Mathlouthi", messagerie: "agmutvil@cegenat.net" },
  { code: "837", nom: "Rihab driss", type: "Agent Stagiaire", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Succursale H,lif", messagerie: "" },
  { code: "838", nom: "Souha ammous", type: "Agent Stagiaire", delegation: "Sfax", gouvernorat: "sfax", chef: "succursale sfaxII", messagerie: "" },
  { code: "839", nom: "Bekri fatma", type: "Agent Stagiaire", delegation: "Tunis nord", gouvernorat: "Ariana", chef: "Succursale Soukra", messagerie: "" },
  { code: "840", nom: "Nouha ayadi", type: "Agent Stagiaire", delegation: "Nord ouest", gouvernorat: "Jendouba", chef: "Succursale Jendouba", messagerie: "" },
  { code: "841", nom: "Imen trabelssi", type: "Agent Stagiaire", delegation: "Nord ouest", gouvernorat: "Testour", chef: "Succursale Testour", messagerie: "" },
  { code: "842", nom: "Asma mattoussi", type: "Agent Stagiaire", delegation: "tunis centre", gouvernorat: "tunis", chef: "Succursale Barcelone", messagerie: "" },
  { code: "843", nom: "OLEA", type: "courtier", delegation: "", gouvernorat: "tunis", chef: "", messagerie: "" },
  { code: "844", nom: "AG sbitla", type: "Agence", delegation: "Nord ouest", gouvernorat: "Kasserine", chef: "Hanen Gueriri", messagerie: "agsbitla@cegenat.net" },
  { code: "845", nom: "cyrine kedadi", type: "Agent Stagiaire", delegation: "tunis centre", gouvernorat: "Tunis", chef: "Succursale Marsa", messagerie: "" },
  { code: "846", nom: "boussalem", type: "Succursale", delegation: "Nord ouest", gouvernorat: "Jendouba", chef: "Wassim Lassemer", messagerie: "lwrm1615@cegenat.net" },
  { code: "847", nom: "jammel", type: "Succursale", delegation: "sahel", gouvernorat: "Sousse", chef: "Hela Belhadj", messagerie: "bhja1384@cegenat.net" },
  { code: "849", nom: "Rym aouaysi", type: "Agent Stagiaire", delegation: "nord ouest", gouvernorat: "Beja", chef: "Succursale Beja", messagerie: "" },
  { code: "850", nom: "Siége", type: "siege", delegation: "Siége", gouvernorat: "", chef: "", messagerie: "" },
  { code: "851", nom: "Borj Ghorbel", type: "succursale", delegation: "Tunis Sud", gouvernorat: "tunis", chef: "Welid mejri", messagerie: "maechery@cegenat.net" },
  { code: "853", nom: "Mourouj 6", type: "Succursale", delegation: "Tunis Sud", gouvernorat: "Ben Arous", chef: "Nadia Farjallah", messagerie: "fnha1718@cegenat.net" },
  { code: "854", nom: "yassine chaouch", type: "Agent Stagiaire", delegation: "sahel", gouvernorat: "Monastir", chef: "Succursale Monastir", messagerie: "" },
  { code: "855", nom: "Agence Digital", type: "siege", delegation: "Siége", gouvernorat: "", chef: "", messagerie: "" },
  { code: "857", nom: "olfa euchi", type: "Agent Stagiaire", delegation: "sahel", gouvernorat: "msaken", chef: "Succursale Msaken", messagerie: "" },
  { code: "858", nom: "Best Lease Gabes", type: "Succursale", delegation: "sfax", gouvernorat: "Gabes", chef: "KCHINI MOEZ", messagerie: "kmiz1580@cegenat.net" },
  { code: "859", nom: "Gafsa II", type: "Succursale", delegation: "sud", gouvernorat: "Gafsa", chef: "Kamel Diwana", messagerie: "Kdla1436@cegenat.net" },
  { code: "860", nom: "AG jardin d'el menzeh", type: "Agence", delegation: "tunis nord", gouvernorat: "tunis", chef: "Nabil Blibech", messagerie: "agnljmzh@cegenat.net" },
  { code: "862", nom: "AG menzeh 1", type: "Agence", delegation: "tunis nord", gouvernorat: "tunis", chef: "Wassim Fatnassi", messagerie: "agmenzh1@cegenat.net" },
];

export const AGENCES_MAPPING = Object.fromEntries(
  RAW_AGENCES.map((a) => [a.code, a])
);

/**
 * Normalise la casse d'un libellé saisi en minuscules (ex: "tunis nord" -> "Tunis Nord")
 */
function normalizeTitleCase(str = "") {
  const s = String(str || "").trim();
  if (!s) return "";
  if (s !== s.toLowerCase()) {
    // Préserver les casses mixtes déjà propres (ex: "Cap Bon", "Tunis Centre"),
    // mais corriger "Siége" -> "Siège" et "Nord ouest" -> "Nord Ouest"
    return s
      .replace(/Siége/gi, "Siège")
      .replace(/\bNord ouest\b/gi, "Nord-Ouest")
      .replace(/\bTunis centre\b/gi, "Tunis Centre")
      .replace(/\bTunis nord\b/gi, "Tunis Nord");
  }
  return s
    .replace(/siége/gi, "Siège")
    .replace(/\bnord ouest\b/gi, "Nord-Ouest")
    .split(/(\s+|-|')/)
    .map((part) => {
      if (!part || /^[\s'-]+$/.test(part)) return part;
      if (part.toLowerCase() === "d") return "d";
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("");
}

/**
 * Formate le nom complet d'une entité selon son type ("Succursale Gabes II", "Agence Sousse", "Courtier INRISE", etc.)
 */
function formatNomComplet(entry) {
  const typeNorm = (entry.type || "").toLowerCase().trim();
  const rawNom = (entry.nom || "").trim();

  if (typeNorm === "siege") {
    if (rawNom.toLowerCase().includes("digital")) return "Agence Digital (Siège)";
    return "Siège";
  }

  if (typeNorm === "succursale") {
    const cleanNom = rawNom === rawNom.toLowerCase() ? normalizeTitleCase(rawNom) : rawNom;
    return `Succursale ${cleanNom}`;
  }

  if (typeNorm === "agence") {
    const withoutPrefix = rawNom.replace(/^AG\s+/i, "").trim();
    const cleanNom = withoutPrefix === withoutPrefix.toLowerCase()
      ? normalizeTitleCase(withoutPrefix)
      : withoutPrefix;
    return `Agence ${cleanNom}`;
  }

  if (typeNorm === "courtier") {
    const cleanNom = ["ars", "ascor", "arco"].includes(rawNom.toLowerCase())
      ? rawNom.toUpperCase()
      : rawNom;
    return `Courtier ${cleanNom}`;
  }

  if (typeNorm === "agent stagiaire") {
    const cleanNom = rawNom === rawNom.toLowerCase() ? normalizeTitleCase(rawNom) : rawNom;
    return `Agent Stagiaire ${cleanNom}`;
  }

  return rawNom || `Agence ${entry.code}`;
}

/**
 * Normalise une chaîne pour la recherche d'agence par libellé (sans accents, minuscules, espaces condensés)
 */
function normalizeAgencyKey(str = "") {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const AGENCES_NAME_INDEX = (() => {
  const exactMap = new Map();
  const shortMap = new Map();
  for (const entry of RAW_AGENCES) {
    const rawKey = normalizeAgencyKey(entry.nom);
    const fullKey = normalizeAgencyKey(formatNomComplet(entry));
    if (rawKey && !exactMap.has(rawKey)) exactMap.set(rawKey, entry);
    if (fullKey && !exactMap.has(fullKey)) exactMap.set(fullKey, entry);

    const stripped = rawKey.replace(/^(ag|agence|succursale|courtier)\s+/i, "").trim();
    if (stripped) {
      if (!shortMap.has(stripped)) shortMap.set(stripped, []);
      shortMap.get(stripped).push(entry);
    }
  }
  return { exactMap, shortMap };
})();

/**
 * Résout un code agence (ex: "827", 827) OU un libellé (ex: "AG Moknine") vers ses informations complètes.
 * Options : { withoutCode: true } pour omettre le code numérique (ex: contrats d'assurance Vie).
 */
export function resolveAgencyInfo(rawCode, options = {}) {
  const { withoutCode = false } = options || {};
  const rawStr = String(rawCode ?? "").trim();
  if (!rawStr) {
    return {
      found: false,
      code: "",
      nom: "",
      type: "",
      delegation: "",
      gouvernorat: "",
      chef: "",
      messagerie: "",
      nomComplet: "Agence non renseignée",
      labelAvecDelegation: "Agence non renseignée",
      displayNoCode: "N/A",
      displayWithCode: "N/A",
    };
  }

  let entry = AGENCES_MAPPING[rawStr];
  if (!entry) {
    const m = rawStr.match(/^0*(\d{2,4})\b/);
    if (m && AGENCES_MAPPING[m[1]]) {
      entry = AGENCES_MAPPING[m[1]];
    }
  }

  // Recherche par nom / canal de souscription (ex: "AG Moknine", "Agence Moknine", "Succursale Sousse 1")
  if (!entry) {
    const normInput = normalizeAgencyKey(rawStr);
    entry = AGENCES_NAME_INDEX.exactMap.get(normInput) || null;
    if (!entry) {
      const strippedInput = normInput.replace(/^(ag|agence|succursale|courtier|bureau)\s+/i, "").trim();
      const candidates = AGENCES_NAME_INDEX.shortMap.get(strippedInput) || [];
      if (candidates.length === 1) {
        entry = candidates[0];
      } else if (candidates.length > 1) {
        const wantsAgence = /^(ag|agence)\b/.test(normInput);
        const wantsSucc = /^succursale\b/.test(normInput);
        entry = candidates.find(c =>
          wantsAgence ? c.type.toLowerCase() === "agence"
            : wantsSucc ? c.type.toLowerCase() === "succursale"
              : false
        ) || candidates[0];
      }
    }
  }

  if (!entry) {
    const alreadyPrefixed = /^(ag\s|agence|succursale|courtier|si[eè]ge|agent\s)/i.test(rawStr);
    const cleanLabel = alreadyPrefixed ? rawStr : `Agence ${rawStr}`;
    return {
      found: false,
      code: withoutCode ? "" : rawStr,
      nom: rawStr,
      type: "",
      delegation: "",
      gouvernorat: "",
      chef: "",
      messagerie: "",
      nomComplet: cleanLabel,
      labelAvecDelegation: cleanLabel,
      displayNoCode: rawStr,
      displayWithCode: rawStr,
    };
  }

  const nomComplet = formatNomComplet(entry);
  const delegationClean = normalizeTitleCase(entry.delegation);
  const gouvernoratClean = normalizeTitleCase(entry.gouvernorat);
  const isSiege = (entry.type || "").toLowerCase() === "siege";

  let labelAvecDelegation = nomComplet;
  if (!isSiege && delegationClean) {
    labelAvecDelegation = `${nomComplet}, Délégation ${delegationClean}`;
  } else if (!isSiege && gouvernoratClean) {
    labelAvecDelegation = `${nomComplet} (${gouvernoratClean})`;
  }

  const displayNoCode = !isSiege && delegationClean
    ? `${nomComplet} (Délégation ${delegationClean})`
    : !isSiege && gouvernoratClean
      ? `${nomComplet} (${gouvernoratClean})`
      : nomComplet;

  const displayWithCode = withoutCode
    ? displayNoCode
    : (!isSiege && delegationClean
      ? `${entry.code} - ${nomComplet} (Délégation ${delegationClean})`
      : !isSiege && gouvernoratClean
        ? `${entry.code} - ${nomComplet} (${gouvernoratClean})`
        : `${entry.code} - ${nomComplet}`);

  return {
    found: true,
    code: withoutCode ? "" : entry.code,
    rawCode: entry.code,
    nom: entry.nom,
    type: entry.type,
    delegation: delegationClean,
    gouvernorat: gouvernoratClean,
    chef: entry.chef,
    messagerie: entry.messagerie,
    nomComplet,
    labelAvecDelegation,
    displayNoCode,
    displayWithCode,
  };
}

export default AGENCES_MAPPING;

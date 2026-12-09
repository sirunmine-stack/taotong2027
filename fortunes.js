
/* ==========================================
   TAOTONG ROYAL FORTUNE 2027
   FORTUNE COLLECTION V1.0
========================================== */

const FORTUNES = [

    {
        id: "F001",
        title: "มหาเศรษฐี",
        category: "wealth",
        description: "ปีนี้เงินทองจะไหลมาเทมา ขอให้ยอดเงินในบัญชีเติบโตยิ่งกว่ายอดช้อปปิ้ง คิดสิ่งใดขอให้สมปรารถนา"
    },

    {
        id: "F002",
        title: "มหาเสน่ห์",
        category: "love",
        description: "ปีนี้เสน่ห์ของท่านจะเปล่งประกาย คนที่แอบชอบจะเริ่มเข้าหา ขอให้เป็นคนโสดและตรงสเปก"
    },

    {
        id: "F003",
        title: "มหาบารมี",
        category: "career",
        description: "ผู้ใหญ่จะเห็นถึงความสามารถของท่าน และมอบหมายงานให้อีกมากมาย ขอให้ครั้งนี้มาพร้อมเงินเดือนที่เพิ่มขึ้น"
    },

    {
        id: "F004",
        title: "มหาโชคลาภ",
        category: "luck",
        description: "โชคลาภกำลังเดินทางมาหาท่าน สิ่งที่เฝ้ารอจะค่อย ๆ สมหวัง ขอให้เป็นปีที่หัวใจเต็มไปด้วยความสุข"
    },

    {
        id: "F005",
        title: "ดวงราชินี",
        category: "funny",
        description: "ปีนี้ท่านจะสวย จะหล่อ จะดูแพง จนผู้คนต้องเหลียวหลัง แม้ยอดเงินในบัญชีจะไม่ให้ความร่วมมือก็ตาม"
    },

    {
        id: "F006",
        title: "มหาทรัพย์",
        category: "wealth",
        description: "เงินเดือนจงเพิ่ม โบนัสจงมา หนี้สินจงหาย ขอให้มีเงินใช้โดยไม่ต้องรอสิ้นเดือน"
    },

    {
        id: "F007",
        title: "เทพแห่งการพักผ่อน",
        category: "funny",
        description: "ปีนี้ขอให้วันหยุดยาวขึ้น งานน้อยลง หัวหน้าไม่ทักหลังเลิกงาน และไม่มีประชุมในเช้าวันจันทร์"
    },

    {
        id: "F008",
        title: "ดวงสมหวัง",
        category: "blessing",
        description: "สิ่งที่ท่านตั้งใจไว้จะค่อย ๆ เป็นรูปเป็นร่าง ความพยายามที่ผ่านมาไม่สูญเปล่า ขอให้ท่านภูมิใจกับทุกก้าวของตัวเอง"
    },

    {
        id: "F009",
        title: "มหามิตร",
        category: "friendship",
        description: "ปีนี้ท่านจะรายล้อมไปด้วยเพื่อนที่ดี กินของอร่อยด้วยกัน หัวเราะด้วยกัน และมีเรื่องให้เม้าท์กันไม่รู้จบ"
    },

    {
        id: "F010",
        title: "เทพแห่งการช้อป",
        category: "funny",
        description: "ของที่อยากได้จะลดราคาในวันที่เงินเดือนออก ขอให้ทุกการกดสั่งซื้อได้รับความคุ้มค่า และไม่ต้องหลบหน้าคนส่งพัสดุ"
    },

    {
        id: "F011",
        title: "มหาสุข",
        category: "health",
        description: "ขอให้ปีนี้ร่างกายแข็งแรง หลับสบาย ตื่นมาอย่างสดชื่น กินของอร่อยได้อย่างมีความสุข และมีเวลาให้ตัวเองมากขึ้น"
    },

    {
        id: "F012",
        title: "ดวงเนื้อคู่",
        category: "love",
        description: "ความรักดี ๆ จะเข้ามาในเวลาที่เหมาะสม ขอให้ได้พบคนที่เข้าใจท่าน รักท่าน และไม่ทำให้ต้องปรึกษาเพื่อนทุกคืน"
    },

    {
        id: "F013",
        title: "มหาความสำเร็จ",
        category: "career",
        description: "ประตูแห่งโอกาสกำลังเปิดออก ขอให้ท่านได้ทำงานที่ชอบ ได้รับผลตอบแทนที่คู่ควร และเติบโตในเส้นทางที่เลือก"
    },

    {
        id: "F014",
        title: "ดวงนักเดินทาง",
        category: "travel",
        description: "ปีนี้ขอให้ได้เที่ยวในสถานที่ที่ใฝ่ฝัน ตั๋วเครื่องบินราคาดี โรงแรมตรงปก และเพื่อนร่วมทริปไม่เทนัด"
    },

    {
        id: "F015",
        title: "มหาปาฏิหาริย์",
        category: "luck",
        description: "เรื่องดี ๆ ที่ไม่คาดคิดกำลังรออยู่ ขอให้จักรวาลใจดีกับท่านเป็นพิเศษ และมีข่าวดีเข้ามาในวันที่ต้องการที่สุด"
    },

    {
        id: "F016",
        title: "เทพแห่งความปัง",
        category: "funny",
        description: "ปีนี้ทำอะไรก็ขอให้ปัง ถ่ายรูปมุมไหนก็รอด ลงสตอรี่คนที่อยากให้เห็นก็เห็น และชีวิตดีจนไม่ต้องลง Close Friends"
    },

    {
        id: "F017",
        title: "มหาอิสระ",
        category: "blessing",
        description: "ขอให้ท่านมีอิสระในการเลือกใช้ชีวิต มีเงิน มีเวลา และมีความสุขกับสิ่งที่รักโดยไม่ต้องรู้สึกผิด"
    },

    {
        id: "F018",
        title: "ดวงผู้มีบุญ",
        category: "funny",
        description: "แต้มบุญที่สะสมมาจะเริ่มทำงาน ขอให้จองบัตรได้ กดของทัน ไม่หลุดคิว และได้สิ่งที่หวังโดยไม่ต้องจ่ายราคารีเซล"
    },

    {
        id: "F019",
        title: "มหาความสุข",
        category: "blessing",
        description: "ขอให้ปีนี้มีวันที่ยิ้มมากกว่าวันที่ร้องไห้ ได้รับความรักอย่างที่สมควรได้รับ และมีความสุขกับเรื่องเล็ก ๆ ในทุกวัน"
    },

    {
        id: "F020",
        title: "พรแห่งเต่าทอง",
        category: "friendship",
        description: "ไม่ว่าปีนี้ชีวิตจะพาท่านไปที่ไหน ขอให้ยังมีแก๊งเต่าทองเป็นพื้นที่แห่งความสุข มีเสียงหัวเราะ และมีกันไปอีกหลายปี"
    }

];

/* ==========================================
   FORTUNE HELPER FUNCTIONS
========================================== */

/* Get all fortunes */

function getAllFortunes() {
    return FORTUNES.map(fortune => ({
        ...fortune
    }));
}

/* Get fortune by ID */

function getFortuneById(id) {

    const fortune = FORTUNES.find(
        item => item.id === id
    );

    return fortune ? { ...fortune } : null;

}

/* Get available fortunes */

function getAvailableFortunes(
    usedFortuneIds = [],
    excludedFortuneIds = []
) {

    const excludedIds = new Set([
        ...usedFortuneIds,
        ...excludedFortuneIds
    ]);

    return FORTUNES
        .filter(fortune =>
            !excludedIds.has(fortune.id)
        )
        .map(fortune => ({ ...fortune }));

}

/* Random fortune */

function drawRandomFortune(
    usedFortuneIds = [],
    excludedFortuneIds = []
) {

    const availableFortunes =
        getAvailableFortunes(
            usedFortuneIds,
            excludedFortuneIds
        );

    if (availableFortunes.length === 0) {

        throw new Error(
            "ไม่มีคำทำนายเหลือในระบบ"
        );

    }

    const randomIndex = Math.floor(
        Math.random() *
        availableFortunes.length
    );

    return {
        ...availableFortunes[randomIndex]
    };

}

/* Validate fortune collection */

function validateFortuneCollection(
    totalPlayers
) {

    if (
        !Number.isInteger(totalPlayers) ||
        totalPlayers < 2
    ) {
        return false;
    }

    const uniqueIds = new Set(
        FORTUNES.map(fortune => fortune.id)
    );

    const validContent = FORTUNES.every(
        fortune =>
            typeof fortune.title === "string" &&
            fortune.title.trim().length > 0 &&
            typeof fortune.description === "string" &&
            fortune.description.trim().length > 0
    );

    return (
        uniqueIds.size === FORTUNES.length &&
        FORTUNES.length >= totalPlayers + 1 &&
        validContent
    );

}

/* END — FORTUNE COLLECTION V1.0 */

// 구글 설문지 "일진록 투표"에 질문을 더하고, 투표 팝업에서 첨부한 사진을 내 드라이브에 저장한다.
const FORM_KEY = "1FAIpQLScLt4M2ZcoPjiKAPziR_PG7r5-TsSVRs_yNDY1RADAb7OBI0w";

// 한 번만 실행
function updateVote() {
  let form;
  const files = DriveApp.getFilesByName("일진록 투표");
  while (files.hasNext()) {
    const file = files.next();
    if (file.getMimeType() !== MimeType.GOOGLE_FORMS) continue;
    const f = FormApp.openById(file.getId());
    if (f.getPublishedUrl().includes(FORM_KEY)) form = f;
  }
  if (!form) throw new Error("일진록 투표 설문지를 찾지 못했습니다.");

  const find = (start) => form.getItems().find((x) => x.getTitle().startsWith(start));
  const q = find("가장 필요한 기능").asMultipleChoiceItem();
  const list = q.getChoices().map((c) => c.getValue());
  const add = "홈 화면(잠금화면)에 주간 바로보기 만들기";
  if (!list.includes(add)) {
    list.splice(list.indexOf("홈 화면에서 바로 보기") + 1, 0, add);
    q.setChoiceValues(list);
  }
  if (!find("더 필요한 기능")) form.addParagraphTextItem().setTitle("더 필요한 기능이 있나요?");
  if (!find("사진 번호")) form.addTextItem().setTitle("사진 번호");

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("FOLDER")) props.setProperty("FOLDER", DriveApp.createFolder("일진록 투표 사진").getId());
  console.log("완료. 사진 폴더: " + DriveApp.getFolderById(props.getProperty("FOLDER")).getUrl());
}

// 사진 받기: 크기 2MB 안팎의 JPEG만, 하루 200장까지
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const p = JSON.parse(e.postData.contents);
    if (!/^[A-Z0-9]{6}$/.test(p.id) || ![1, 2, 3].includes(p.n)) return reply(false);
    if (typeof p.data !== "string" || p.data.length > 3000000) return reply(false);
    const bytes = Utilities.base64Decode(p.data);
    if ((bytes[0] & 255) !== 0xff || (bytes[1] & 255) !== 0xd8) return reply(false);

    lock.waitLock(20000);
    const props = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd");
    const [day, count] = (props.getProperty("COUNT") || "").split("|");
    const n = day === today ? Number(count) : 0;
    if (n >= 200) return reply(false);
    props.setProperty("COUNT", today + "|" + (n + 1));
    DriveApp.getFolderById(props.getProperty("FOLDER"))
      .createFile(Utilities.newBlob(bytes, "image/jpeg", p.id + "-" + p.n + ".jpg"));
    return reply(true);
  } catch (err) {
    return reply(false);
  } finally {
    lock.releaseLock();
  }
}

function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
}

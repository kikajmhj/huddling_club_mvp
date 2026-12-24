import { textLink } from "./classes";

const YOUTUBE_TERMS_URL = "https://www.youtube.com/t/terms";
const GOOGLE_PRIVACY_URL = "https://www.google.com/policies/privacy";

// YouTube API 서비스를 쓴다는 안내(D20). YouTube 정책에 따라 동의 화면에서 알리고, 설정에서 언제든 다시 볼 수 있다.
export function YoutubeTerms({ className }: { className?: string }) {
  return (
    <p className={className}>
      YouTube 링크는 YouTube API 서비스로 제목과 설명을 가져오고, AI에는
      보내지 않아요. 이 서비스를 쓰면{" "}
      <a
        href={YOUTUBE_TERMS_URL}
        target="_blank"
        rel="noreferrer"
        className={textLink}
      >
        YouTube 서비스 약관
      </a>
      에 동의하는 것이고,{" "}
      <a
        href={GOOGLE_PRIVACY_URL}
        target="_blank"
        rel="noreferrer"
        className={textLink}
      >
        Google 개인정보처리방침
      </a>
      이 적용돼요.
    </p>
  );
}

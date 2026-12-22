import type { NativeRouteProps } from "./registry";
import { DocumentPage } from "./PrivacyPage";

/** Terms of Use: the same document reading as the privacy policy, at its own route. */
export default function TermsPage(props: NativeRouteProps) {
  return <DocumentPage {...props} kind="terms" />;
}

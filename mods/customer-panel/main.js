import { View, div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { theme } from "herdr";

export default class CustomerPanel extends View {
  render() {
    const t = theme();
    return v_flex().size_full().p(10).child(div().text_size(13).font_semibold().text_color(t.foreground).child("Customer"));
  }
}

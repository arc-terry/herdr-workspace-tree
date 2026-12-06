import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { closeOverlay, props, setShared, theme } from "herdr";

export default class FilesWindow extends View {
  render() {
    const t = theme(), overlay = props()?.overlay;
    return h_flex().id("customer-files-window").size_full().px(12).items_center().gap(8).bg(t.surface).border_b(1).border_color(t.border)
      .child(svg("mods/files/file.svg").size(14).text_color(t.muted))
      .child(div().flex_1().font_semibold().text_color(t.foreground).child("Files"))
      .child(div().id("customer-files-close").p(4).rounded(5).text_color(t.muted).cursor_pointer().hover(el => el.bg(t.hover).text_color(t.foreground))
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click(() => { setShared("customer-files-open", false); closeOverlay(overlay); })
        .child("×"));
  }
}

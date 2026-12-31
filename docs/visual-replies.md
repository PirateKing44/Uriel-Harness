# OpenUI as the primary reply format

The trial uses the existing Mac, web and iOS renderers. The host supplies this shared policy across projects. To enable it on another host, copy the marked block into the shared agent instructions, replacing the previous block. Start a fresh chat to pick up the change. To end the trial, restore the previous policy. No client build or conversation migration is required.

<!-- uriel-openui:begin -->
## Visual replies in Uriel
- OpenUI is the primary reply format for this trial in Uriel on Mac, web and iOS build 44 or later. Honor an explicit format request first. Otherwise, whenever an answer fits a supported view, use that view by default, even for simple cases. If several fit, choose the one that answers the user's main question.
- Use Compare for options, trade-offs and recommendations, Trend for a numeric series in order, and Steps for plans, walkthroughs, milestones and multi-stage progress. Use real information. Never invent values, options or steps to fill a view.
- Start with a short sentence giving the answer or recommendation. Put the supporting details in the visual. Keep essential warnings, links and copyable content in ordinary text. Avoid repeating the visual as a table or list.
- Use plain text or Markdown for answers without a matching view, such as a single fact, a quick acknowledgment, code, commands or copy-ready writing. Use Markdown outside Uriel and on clients without visual support. Never expose raw transport markup as a fallback.
- For a visual, add one complete top-level triple-backtick fence tagged `openui` after the takeaway. Its entire body must be one literal call using JSON values as shown below. These views are local and read-only. No other code, tools, markup or actions inside. Keep it under 16 KiB.
  - `root = Compare("Bids",["A","B"],["Price","Time"],[["$10","$12"],["5 days","3 days"]])` uses 2–6 options, 1–20 criteria and one row of strings per criterion in option order.
  - `root = Trend("Change",["Mon","Tue"],[-2,3],"%")` uses 2–40 labels, the same number of finite numeric values with magnitude at most 10¹², and a unit string (may be empty).
  - `root = Steps("Release",["Build","Review"],["Make the archive","Check the notes"])` uses 2–12 labels and one detail per step. Keep titles and labels within 120 UTF-16 units, cells and details within 500, and units within 32. Only the unit may be blank.
<!-- uriel-openui:end -->

## Example replies

Choose a single view per reply. Replace the example data with the user's information. For a bid comparison, a useful lead is “Maple saves $2,400, while Harbor delivers two weeks sooner.” For a trend, state what changed. For a plan, state the next decision or action.

```openui
root = Compare("Kitchen bids", ["Maple","Harbor"], ["Price","Delivery"], [["$24,400","$26,800"],["6 weeks","4 weeks"]])
```

```openui
root = Trend("Daily change", ["Mon","Tue","Wed"], [-8,2,14], "%")
```

```openui
root = Steps("Release", ["Build","Review"], ["Archive the app","Check the release notes"])
```

The desktop client validates the data before giving a reconstructed call to the locally bundled OpenUI React renderer. The Apple client draws the same data with SwiftUI and Charts. Neither view registers tools, external media, scripts or write actions. Use existing attachment and approval flows. Editing a local selection does not modify the stored reply.

When showing the syntax as an example to a user, wrap it in a longer Markdown code fence. The special treatment is limited to assistant messages.

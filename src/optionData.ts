/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Single source of the Rainmeter option data. Hover, completion and
 * validation all read this module, so an option is described once.
 *
 * @file optionData.ts
 * @module optionData
 */

/** One value offered by the completion. */
export interface ValueItem {
	/** Text shown in the list. */
	label: string;
	/** Text inserted, when it differs from the label. */
	insert?: string;
	/** Explanation shown next to the item. */
	doc?: string;
}

/** Values accepted by an option. */
export type ValueSpec =
	| { kind: "list"; items: readonly ValueItem[] }
	| { kind: "colors" }
	| { kind: "snippet"; label: string; snippet: string; doc: string };

/** Scope of an option for the validation. */
export type OptionScope = "shared" | "String" | "Image";

/** Description of one skin option. */
export interface OptionInfo {
	/** Canonical spelling of the key. */
	key: string;
	/** Meters that accept the key; `shared` keys are accepted by every meter. */
	scope: readonly OptionScope[];
	description?: string;
	values?: ValueSpec;
}

const list = (...labels: string[]): ValueSpec => ({
	kind: "list",
	items: labels.map((label) => ({ label })),
});

const range = (start: number, end: number, step = 1): ValueSpec => {
	const items: ValueItem[] = [];
	for (let value = start; value <= end; value += step) {
		items.push({ label: String(value) });
	}
	return { kind: "list", items };
};

const items = (values: readonly ValueItem[]): ValueSpec => ({ kind: "list", items: values });

const BINARY = list("0", "1");
const FONT_WEIGHTS = range(100, 900, 100);
const UPDATE_STEPS = range(0, 1000, 50);
const SEPARATION = range(-2, 2);
const FRAMES = range(1, 10);
const ALPHAS = range(0, 250, 50);
const CLIP_STRING = range(0, 2);
const DECIMALS = range(0, 3);
const SCALES = range(1, 3);
const LOAD_ORDER = range(-1, 2);
const FADE_DURATIONS = range(250, 2500, 50);
const ALWAYS_ON_TOP = range(-2, 2);
const ANGLES_360 = range(0, 360, 90);
const ANGLES_270 = range(0, 270, 90);
const ASPECT = range(0, 2);
const STRING_ALIGN = list(
	"Left",
	"Right",
	"Center",
	"LeftTop",
	"RightTop",
	"CenterTop",
	"LeftBottom",
	"RightBottom",
	"CenterBottom",
	"LeftCenter",
	"RightCenter",
	"CenterCenter",
);
const BITMAP_ALIGN = list("Left", "Center", "Right");
const GRAPH_START = list("Left", "Right");
const ORIENTATION = list("Horizontal", "Vertical");
const FLIP = list("None", "Horizontal", "Vertical", "Both");
const STRING_CASE = list("None", "Upper", "Lower", "Proper");
const STRING_STYLE = list("Normal", "Bold", "Italic", "BoldItalic");
const STRING_EFFECT = list("None", "Shadow", "Border");
const CURSORS = list(
	"HAND",
	"TEXT",
	"HELP",
	"BUSY",
	"CROSS",
	"PEN",
	"NO",
	"SIZE_ALL",
	"SIZE_NESW",
	"SIZE_NS",
	"SIZE_NWSE",
	"SIZE_WE",
	"UPARROW",
	"WAIT",
);
const FONTS = list(
	"Arial",
	"Calibri",
	"Tahoma",
	"Verdana",
	"Times New Roman",
	"Georgia",
	"Courier New",
	"Comic Sans MS",
	"Trebuchet MS",
	"Impact",
	"Consolas",
	"Lucida Console",
	"Segoe UI",
	"Roboto",
	"Helvetica",
);
const COLORS: ValueSpec = { kind: "colors" };

/** Colors offered for the options that take a color. */
export const COLOR_SUGGESTIONS: readonly ValueItem[] = [
	{ label: "255,255,255,255", doc: "White, fully opaque." },
	{ label: "0,0,0,255", doc: "Black, fully opaque." },
	{ label: "255,0,0,255", doc: "Red, fully opaque." },
	{ label: "0,255,0,255", doc: "Green, fully opaque." },
	{ label: "0,0,255,255", doc: "Blue, fully opaque." },
	{ label: "128,128,128,255", doc: "Gray, fully opaque." },
	{ label: "255,255,0,255", doc: "Yellow, fully opaque." },
];
const IMAGE_CROP: ValueSpec = {
	kind: "snippet",
	label: "Left,Top,Width,Height,Origin",
	snippet: "${1:0},${2:0},${3:100},${4:100},${5|1,2,3,4,5|}",
	doc: "Crops the image to the given rectangle. Origin is optional: 1 = TopLeft (default), 2 = TopRight, 3 = BottomRight, 4 = BottomLeft, 5 = Center.",
};

/** Values of `Meter=`. */
export const METER_TYPES = list(
	"Bar",
	"Bitmap",
	"Button",
	"Histogram",
	"Image",
	"Line",
	"Rotator",
	"Roundline",
	"Shape",
	"String",
);

/** Values of `Measure=`. */
export const MEASURE_TYPES = list(
	"Calc",
	"CPU",
	"FreeDiskSpace",
	"Loop",
	"Memory",
	"NetIn",
	"NetOut",
	"NetTotal",
	"PhysicalMemory",
	"Plugin",
	"Registry",
	"Script",
	"String",
	"SwapMemory",
	"Time",
	"Uptime",
);

/** Values of `Plugin=` (plugins that ship with Rainmeter). */
export const PLUGIN_TYPES = list(
	"ActionTimer",
	"AdvancedCPU",
	"AudioLevel",
	"CoreTemp",
	"FileView",
	"FolderInfo",
	"InputText",
	"MediaKey",
	"NowPlaying",
	"PerfMon",
	"Ping",
	"PowerPlugin",
	"Process",
	"QuotePlugin",
	"RecycleManager",
	"ResMon",
	"RunCommand",
	"SpeedFan",
	"SysInfo",
	"UsageMonitor",
	"WebParser",
	"WiFiStatus",
	"Win7AudioPlugin",
	"WindowMessagePlugin",
);
const TRANSFORM_STROKE = items([
	{
		"label": "Normal",
		"doc":
			"Normal (default) : \nThe line width will be impacted by any scale or skew transforms from TransformationMatrix.",
	},
	{
		"label": "Fixed",
		"doc":
			"Fixed : \nThe line width will not be impacted by any transforms from TransformationMatrix.\nThe width will be fixed to the width defined in LineWidth.",
	},
]);
const INLINE_SETTINGS = items([
	{
		"label": "CharacterSpacing  Leading | Trailing | Minimum Advance Width",
		"doc":
			"This will increase the leading space before characters and the trailing space after characters.",
		"insert": "CharacterSpacing",
	},
	{
		"label": "Shadow XOffset | YOffset | BlurAmount | Color",
		"doc": "Used to create a Drop Shadow on all or part of the string.",
		"insert": "Shadow",
	},
	{
		"label": "Strikethrough",
		"doc":
			"Used to Strikethrough characters in part or all of the string. No parameter required.",
		"insert": "Strikethrough",
	},
	{
		"label": "Italic",
		"doc":
			"Uses Italic characters in part or all of the string. No parameter required. This will be simulated by Rainmeter if not supported by the font family.",
		"insert": "Italic",
	},
	{
		"label": "Oblique",
		"doc":
			"Uses Oblique characters in part or all of the string. No parameter required. This will be simulated by Rainmeter if not supported by the font family.",
		"insert": "Oblique",
	},
	{
		"label": "Underline",
		"doc": "Used to Underline characters in part or all of the string. No parameter required.",
		"insert": "Underline",
	},
	{
		"label": "Face | font family name",
		"doc": "This uses the same values as the setting for FontFace on the meter.",
		"insert": "Face",
	},
	{
		"label": "Size | numeric point size",
		"doc": "This uses the same values as the setting for FontSize on the meter.",
		"insert": "Size",
	},
	{
		"label": "Color  | rrr,ggg,bbb,aaa",
		"doc": "This uses the same values as the setting for FontColor on the meter.",
		"insert": "Color",
	},
	{
		"label": "Weight  | FontWeight",
		"doc":
			"This will simulate a FontWeight.\n100 - Thin (Hairline)\n200 - Extra Light (Ultra Light)\n300 - Light|400 - Regular (Normal)\n500 - Medium \n600 - Semi Bold (Demi Bold)\n700 - Bold  \n800 - Extra Bold (Ultra Bold) \n900 - Black (Heavy) \n950 - Extra Black (UltraBlack)",
		"insert": "Weight",
	},
	{
		"label": "Case  | CaseType",
		"doc":
			"1.Lower - (All characters lower case)\n2.Upper  - (All characters upper case)\n3.Proper - (First character of each word upper case, the balance lower case)\n4.Sentence - (First character of each sentence upper case, the balance lower case).",
		"insert": "Case",
	},
	{
		"label": "Stretch | compressed / expanded values",
		"doc":
			"1 - Ultra-Condensed\n2 - Extra-Condensed\n3 - Condensed\n4 - Semi-Condensed\n5 - Normal\n6 - Semi-Expanded\n7 - Expanded\n8 - Extra-Expanded\n9 - Ultra-Expanded",
		"insert": "Stretch",
	},
	{
		"label": "Typography | code",
		"doc":
			"smcp - Small Capitals\nonum - Old Style Figures\nsups - Superscript\nsubs - Subscript\ncpsp - Capital Spacing\nss01 - Stylistic Set 1\nss02 - Stylistic Set 2",
		"insert": "Typography",
	},
	{
		"label": "GradientColor Angle | Color ; Percentage | Color ; Percentage",
		"doc":
			"Defines a color gradient, at any angle, to be used on the selected text. This can consist of two or more colors as desired, with percentage points being used to define transition points for each color.\nThe Angle is defined as:\n0 (360) - Right to Left\n90 - Bottom to Top\n180 - Left to Right\n270 - Top to Bottom",
		"insert": "GradientColor",
	},
]);
const BACKGROUND_MODES = items([
	{
		"label": "0",
		"doc": "(Image as defined by Background) : Uses the background image as defined.",
	},
	{
		"label": "1",
		"doc": "(Transparent background) : Makes the background transparent.",
	},
	{
		"label": "2",
		"doc": "(Fill with a solid color) : Fills the background with a solid color.",
	},
	{
		"label": "3",
		"doc":
			"(Fill by scaling image as defined by Background) : Scales the image to fill the background.",
	},
	{
		"label": "4",
		"doc":
			"(Fill by tiling image as defined by Background) : Tiles the image to fill the background.",
	},
]);
const BLUR_REGIONS = items([
	{
		"label": "0",
		"doc": "(Region is disabled) : No blur region is applied.",
	},
	{
		"label": "1",
		"doc": "(Rectangular region) : Applies a rectangular blur region.",
	},
	{
		"label": "2",
		"doc":
			"(Rectangular region with rounded corners) : Applies a rectangular blur region with rounded corners. Requires a defined Radius.",
	},
	{
		"label": "3",
		"doc": "(Elliptical region) : Applies an elliptical blur region.",
	},
]);
const BEVEL_TYPES = items([
	{
		"label": "0",
		"doc": "(No bevel) : No bevel effect is applied.",
	},
	{
		"label": "1",
		"doc": "(Raised) : Applies a raised bevel effect to the element.",
	},
	{
		"label": "2",
		"doc": "(Sunken) : Applies a sunken bevel effect to the element.",
	},
]);
const ON_HOVER = items([
	{
		"label": "0",
		"doc": "(Do Nothing - default) : No action is taken.",
	},
	{
		"label": "1",
		"doc":
			"(Hide) : Skin will fade between the value in AlphaValue and hidden. If no AlphaValue is defined, it will simply fade between fully visible and hidden.",
	},
	{
		"label": "2",
		"doc": "(Fade in) : Skin will fade between the value in AlphaValue and fully visible.",
	},
	{
		"label": "3",
		"doc": "(Fade out) : Skin will fade between the value in AlphaValue and hidden.",
	},
]);
/** Every known option, in one table. */
export const OPTIONS: readonly OptionInfo[] = [
	{
		key: "AccurateText",
		scope: [],
		description: "Define AccurateText in Skin. Example: `AccurateText=1`.",
		values: BINARY,
	},
	{
		key: "Active",
		scope: [],
		description: "Sets whether the skin or meter is active. Example: `Active=1`.",
	},
	{
		key: "AlphaValue",
		scope: [],
		description:
			"Sets the transparency of the skin. Valid values range from 0 (fully transparent) to 255 (fully visible). Example: `AlphaValue=255`.",
		values: ALPHAS,
	},
	{
		key: "AlwaysOnTop",
		scope: [],
		description: "Keeps the skin on top of other windows. Example: `AlwaysOnTop=1`.",
		values: ALWAYS_ON_TOP,
	},
	{
		key: "AnchorX",
		scope: [],
		description: "Sets the X anchor position of the skin or meter. Example: `AnchorX=0.5`.",
	},
	{
		key: "AnchorY",
		scope: [],
		description: "Sets the Y anchor position of the skin or meter. Example: `AnchorY=0.5`.",
	},
	{
		key: "Angle",
		scope: ["String"],
		description: "Defines the angle of the text in radians. Example: `Angle=0`.",
	},
	{
		key: "AntiAlias",
		scope: ["shared"],
		description:
			"Defines the Antialias Attribute for string like  meter. Example: `Antialias=1`.",
		values: BINARY,
	},
	{
		key: "AutoScale",
		scope: ["String"],
		description:
			"If set to 1, the histogram is automatically scaled to show all the values. Example: `AutoScale=1`.",
		values: BINARY,
	},
	{
		key: "AutoSelectScreen",
		scope: [],
		description: "Automatically selects the screen for a skin. Example: `AutoSelectScreen=1`.",
		values: BINARY,
	},
	{
		key: "Background",
		scope: [],
		description: "Path of a background image file. Example: `Background=background.png`.",
	},
	{
		key: "BackgroundMargins",
		scope: [],
		description:
			"Defines margins of the Background image that are not scaled. Example: `BackgroundMargins=0,10,0,20`.",
	},
	{
		key: "BackgroundMode",
		scope: [],
		description: "Defines the background mode for the skin. Example: `BackgroundMode=2`.",
		values: BACKGROUND_MODES,
	},
	{
		key: "BarBorder",
		scope: [],
		description: "Defines the border for a bar meter. Example: `BarBorder=1`.",
	},
	{
		key: "BarColor",
		scope: [],
		description: "Sets the color for a bar meter. Example: `BarColor=0,255,0`.",
		values: COLORS,
	},
	{
		key: "BarImage",
		scope: [],
		description: "Sets the image for a bar meter. Example: `BarImage=bar.png`.",
	},
	{
		key: "BarOrientation",
		scope: [],
		description:
			"Defines the orientation of a bar meter. Example: `BarOrientation=Horizontal`.",
		values: ORIENTATION,
	},
	{ key: "BevelColor", scope: ["shared"], values: COLORS },
	{ key: "BevelColor1", scope: ["shared"], values: COLORS },
	{ key: "BevelColor2", scope: ["shared"], values: COLORS },
	{
		key: "BevelType",
		scope: ["shared"],
		description:
			"If enabled, draws a bevel around the edges of the entire skin when BackgroundMode=2. Example: `BevelType=1`.",
		values: BEVEL_TYPES,
	},
	{
		key: "BitmapAlign",
		scope: [],
		description: "Aligns the bitmap images within a meter. Example: `BitmapAlign=Center`.",
		values: BITMAP_ALIGN,
	},
	{
		key: "BitmapDigits",
		scope: [],
		description: "Defines the number of digits in a bitmap meter. Example: `BitmapDigits=3`.",
	},
	{
		key: "BitmapExtend",
		scope: [],
		description:
			"Defines the extension for bitmap images in a meter. Example: `BitmapExtend=.png`.",
		values: BINARY,
	},
	{
		key: "BitmapFrames",
		scope: [],
		description: "Sets the number of frames for a bitmap meter. Example: `BitmapFrames=5`.",
		values: FRAMES,
	},
	{
		key: "BitmapImage",
		scope: [],
		description: "Sets the image for a bitmap meter. Example: `BitmapImage=bitmap.png`.",
	},
	{
		key: "BitmapSeparation",
		scope: [],
		description: "Sets the separation between bitmap images. Example: `BitmapSeparation=5`.",
		values: SEPARATION,
	},
	{
		key: "BitmapTransitionFrames",
		scope: [],
		description:
			"Defines the number of transition frames for a bitmap meter. Example: `BitmapTransitionFrames=10`.",
	},
	{
		key: "BitmapZeroFrame",
		scope: [],
		description: "Sets the zero frame index for a bitmap meter. Example: `BitmapZeroFrame=0`.",
		values: BINARY,
	},
	{
		key: "Blur",
		scope: [],
		description: "Set to 1 to enable Aero Blur on Windows 7. Example: `Blur=1`.",
	},
	{
		key: "BlurRegion",
		scope: [],
		description:
			"Defines areas and shapes of the regions of the skin to be blurred. Example: `BlurRegion=Type,0,0,100,100,10`.",
		values: BLUR_REGIONS,
	},
	{
		key: "BothColor",
		scope: [],
		description: "Sets the Colors for the histogram. Example: `BothColor=0,0,255`.",
		values: COLORS,
	},
	{
		key: "BothGreyScale",
		scope: [],
		description:
			"Applies greyscale to both primary and secondary images. If set to 1, the image is greyscaled (color desaturated). Example: `BothGreyScale=1`.",
		values: BINARY,
	},
	{
		key: "BothImage",
		scope: [],
		description:
			"BothImage is the image used where the histogram elements overlap. Example: `BothImage=overlap.png`.",
	},
	{
		key: "BothImageAlpha",
		scope: [],
		description:
			"Sets the alpha transparency for both primary and secondary images. Example: `BothImageAlpha=128`.",
		values: ALPHAS,
	},
	{
		key: "BothImageColorMatrixN",
		scope: [],
		description:
			"Applies the color matrix transformation to both primary and secondary images. Example: `BothImageColorMatrixN=1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1`.",
	},
	{
		key: "BothImageCrop",
		scope: [],
		description:
			"Crops both primary and secondary images within the specified bounds. Example: `BothImageCrop=0,0,100,100`.",
		values: IMAGE_CROP,
	},
	{
		key: "BothImageFlip",
		scope: [],
		description:
			"Flips the image. Valid values are None, Horizontal, Vertical, or Both. Example: `BothImageFlip=Both`.",
		values: FLIP,
	},
	{
		key: "BothImagePath",
		scope: [],
		description:
			"Path to the location of optional image used as both histograms. Example: `BothImagePath=images/both.png`.",
	},
	{
		key: "BothImageRotate",
		scope: [],
		description:
			"Rotates both primary and secondary images by the specified angle. Example: `BothImageRotate=90`.",
		values: ANGLES_270,
	},
	{
		key: "BothImageTint",
		scope: [],
		description:
			"Applies a tint to both primary and secondary images. Example: `BothImageTint=0,0,255`.",
		values: COLORS,
	},
	{
		key: "ButtonCommand",
		scope: [],
		description:
			"Sets the command to run when the button is clicked. Example: `ButtonCommand=RunApp`.",
	},
	{
		key: "ButtonImage",
		scope: [],
		description: "Defines the image for a button meter. Example: `ButtonImage=button.png`.",
	},
	{
		key: "Clamp",
		scope: [],
		description: "Defines the Clamp Attribute for meter. Example: `Clamp=0,100`.",
	},
	{
		key: "ClickThrough",
		scope: [],
		description: "Enables or disables click-through for a skin. Example: `ClickThrough=1`.",
	},
	{
		key: "ClipString",
		scope: ["String"],
		description:
			"Controls how strings are truncated (clipped) or wrapped to fit in or expand the containing meter. Example: `ClipString=1`.",
		values: CLIP_STRING,
	},
	{
		key: "ClipStringH",
		scope: ["String"],
		description:
			"Sets a maximum height that the meter will expand to accommodate the string when ClipString=2. Example: `ClipStringH=50`.",
	},
	{
		key: "ClipStringW",
		scope: ["String"],
		description:
			"Sets a maximum width that the meter will expand to accommodate the string when ClipString=2. Example: `ClipStringW=200`.",
	},
	{ key: "ColorMatrix1", scope: ["Image"] },
	{ key: "ColorMatrix2", scope: ["Image"] },
	{ key: "ColorMatrix3", scope: ["Image"] },
	{ key: "ColorMatrix4", scope: ["Image"] },
	{ key: "ColorMatrix5", scope: ["Image"] },
	{
		key: "ColorMatrixN",
		scope: [],
		description:
			"Defines a 5x5 matrix used to manipulate the color values of the image. Example: `ColorMatrix1=1;0;0;0;0; ColorMatrix2=0;1;0;0;0;`.",
	},
	{
		key: "Combine",
		scope: [],
		description: "Defines the Combine Attribute for shape meter. Example: `Combine=1`.",
	},
	{
		key: "Container",
		scope: ["shared"],
		description:
			"Defines a container for meters and controls. Example: `Container=MainContainer`.",
	},
	{
		key: "ContextAction",
		scope: [],
		description:
			"Action triggered by clicking the corresponding ContextTitleN item. Example: `ContextAction=MyActionFunction`.",
	},
	{
		key: "ContextTitle",
		scope: [],
		description:
			"If not blank, adds an item to the skin's context menu under 'Custom skin actions'. Example: `ContextTitle=My Action`.",
	},
	{
		key: "ControlAngle",
		scope: [],
		description:
			"If ControlAngle is 1 (default), then the percentage value of the measure that is bound to the meter controls the angle of the line. Example: `ControlAngle=1`.",
		values: BINARY,
	},
	{
		key: "ControlLength",
		scope: [],
		description:
			"If ControlLength is set to 1, then the percentage value of the measure that is bound to the meter controls the length of the line. Example: `ControlLength=1`.",
		values: BINARY,
	},
	{
		key: "ControlStart",
		scope: [],
		description: "Defines the start position of a control element. Example: `ControlStart=0`.",
		values: BINARY,
	},
	{
		key: "DefaultAlphaValue",
		scope: [],
		description:
			"Sets the transparency of the skin. Valid values range from 0 (fully transparent) to 255 (fully visible). Example: `DefaultAlphaValue=255`.",
		values: ALPHAS,
	},
	{
		key: "DefaultAlwaysOnTop",
		scope: [],
		description:
			"Defines whether the window should always stay on top of other windows (true or false). Example: `DefaultAlwaysOnTop=1`.",
		values: ALWAYS_ON_TOP,
	},
	{
		key: "DefaultAnchorX",
		scope: [],
		description:
			"Defines the default X anchor point of the window. Example: `DefaultAnchorX=0`.",
	},
	{
		key: "DefaultAnchorY",
		scope: [],
		description:
			"Defines the default Y anchor point of the window. Example: `DefaultAnchorY=0`.",
	},
	{
		key: "DefaultAutoSelectScreen",
		scope: [],
		description:
			"Defines whether the screen selection is automatic (true or false). Example: `DefaultAutoSelectScreen=1`.",
		values: BINARY,
	},
	{
		key: "DefaultClickThrough",
		scope: [],
		description:
			"Defines whether the window allows click-through (true or false). Example: `DefaultClickThrough=1`.",
		values: BINARY,
	},
	{
		key: "DefaultDraggable",
		scope: [],
		description:
			"If set to 1, the skin can be dragged around with the mouse. Example: `DefaultDraggable=1`.",
		values: BINARY,
	},
	{
		key: "DefaultFadeDuration",
		scope: [],
		description:
			"Defines the default fade duration for window visibility. Example: `DefaultFadeDuration=500`.",
		values: FADE_DURATIONS,
	},
	{
		key: "DefaultKeepOnScreen",
		scope: [],
		description:
			"Defines whether the window should stay on the screen (true or false). Example: `DefaultKeepOnScreen=1`.",
		values: BINARY,
	},
	{
		key: "DefaultOnHover",
		scope: [],
		description:
			"Controls the transparency of the skin when the mouse is moved on and off of it. Example: `DefaultOnHover=1`.",
		values: ON_HOVER,
	},
	{
		key: "DefaultSavePosition",
		scope: [],
		description:
			"Defines whether the window's position should be saved (true or false). Example: `DefaultSavePosition=1`.",
		values: BINARY,
	},
	{
		key: "DefaultSnapEdges",
		scope: [],
		description:
			"If set to 1, the skin will snap onto screen edges and other skins when moved. Example: `DefaultSnapEdges=1`.",
		values: BINARY,
	},
	{
		key: "DefaultStartHidden",
		scope: [],
		description: "If set to 1, the skin will start hidden. Example: `DefaultStartHidden=1`.",
		values: BINARY,
	},
	{
		key: "DefaultUpdateDivider",
		scope: [],
		description:
			"Default number of updates at which skin measure and meter values are updated. Example: `DefaultUpdateDivider=1`.",
		values: UPDATE_STEPS,
	},
	{
		key: "DefaultWindowX",
		scope: [],
		description: "Defines the default X position of the window. Example: `DefaultWindowX=100`.",
	},
	{
		key: "DefaultWindowY",
		scope: [],
		description: "Defines the default Y position of the window. Example: `DefaultWindowY=100`.",
	},
	{
		key: "Disabled",
		scope: [],
		description: "Disables a meter or skin functionality. Example: `Disabled=1`.",
	},
	{
		key: "Draggable",
		scope: [],
		description:
			"If set to 1, the skin can be dragged around with the mouse. Example: `Draggable=1`.",
		values: BINARY,
	},
	{
		key: "DraggableDefault",
		scope: [],
		description:
			"Sets the default draggable behavior for a skin. Example: `DraggableDefault=1`.",
	},
	{
		key: "DragGroup",
		scope: ["shared"],
		description: "Specifies the group for dragging a meter. Example: `DragGroup=Group1`.",
	},
	{
		key: "DragMarginsDefault",
		scope: [],
		description:
			"Uses 4 values (left, top, right, bottom) to define the area from where the window can be dragged. Example: `DragMarginsDefault=0,0,0,0`.",
	},
	{
		key: "DynamicVariables",
		scope: ["shared"],
		description: "Enables or disables dynamic variables. Example: `DynamicVariables=1`.",
		values: BINARY,
	},
	{
		key: "DynamicWindowSize",
		scope: [],
		description: "Define DynamicWindowSize in Skin. Example: `DynamicWindowSize=1`.",
		values: BINARY,
	},
	{
		key: "Extend",
		scope: [],
		description:
			"A special modifier that will allow you to move Attribute and/or Transform modifiers from the ShapeN option to one or more named options in the meter. Example: `Extend=1`.",
	},
	{
		key: "FadeDuration",
		scope: [],
		description: "Sets the fade duration for a meter or skin. Example: `FadeDuration=500`.",
		values: FADE_DURATIONS,
	},
	{
		key: "FillColor",
		scope: [],
		description: "Sets the fill color for a meter. Example: `FillColor=0,255,0`.",
	},
	{
		key: "Flip",
		scope: [],
		description: "Flips the bar in a bar meter. Example: `Flip=1`.",
		values: BINARY,
	},
	{
		key: "FontColor",
		scope: ["String"],
		description: "Sets the font color in hexadecimal RGB. Example: `FontColor=255,255,255`.",
		values: COLORS,
	},
	{
		key: "FontEffectColor",
		scope: ["String"],
		description:
			"Sets the font color for string effects. Example: `FontEffectColor=255,255,0`.",
		values: COLORS,
	},
	{
		key: "FontFace",
		scope: ["String"],
		description: "Specifies the font face to use for string meters. Example: `FontFace=Arial`.",
		values: FONTS,
	},
	{
		key: "FontSize",
		scope: ["String"],
		description: "Sets the font size for string meters. Example: `FontSize=12`.",
	},
	{
		key: "FontWeight",
		scope: ["String"],
		description: "Sets the weight of the font. Example: `FontWeight=Bold`.",
		values: FONT_WEIGHTS,
	},
	{
		key: "Formula",
		scope: [],
		description: "Defines the Formula in the measure. Example: `Formula=Value*2`.",
	},
	{
		key: "GradientAngle",
		scope: ["shared"],
		description:
			"Angle of the gradient in degrees when BackgroundMode=2. Example: `GradientAngle=45`.",
		values: ANGLES_360,
	},
	{
		key: "GraphOrientation",
		scope: [],
		description:
			"Orientation of the graph elements. Valid values are Horizontal and Vertical. Example: `GraphOrientation= Vertical`.",
		values: ORIENTATION,
	},
	{
		key: "GraphStart",
		scope: [],
		description:
			"Starting point of the graph. Valid values are Left and Right. Example: `GraphStart=Left`.",
		values: GRAPH_START,
	},
	{
		key: "Greyscale",
		scope: ["Image"],
		description:
			"If set to 1, the image is greyscaled (color desaturated). Example: `GreyScale=1`.",
		values: BINARY,
	},
	{
		key: "Group",
		scope: ["shared"],
		description: "Defines the group for a meter. Example: `Group=Group1`.",
	},
	{ key: "H", scope: ["shared"], description: "Sets the height of the meter. Example: `H=100`." },
	{
		key: "Hidden",
		scope: ["shared"],
		description: "Hides or shows a meter. Example: `Hidden=1`.",
		values: BINARY,
	},
	{
		key: "HorizontalLineColor",
		scope: [],
		description:
			"Color of the horizontal marker lines (for HorizontalLines=1). Example: `HorizontalLineColor=255,0,0`.",
		values: COLORS,
	},
	{
		key: "HorizontalLines",
		scope: [],
		description:
			"If set to 1, horizontal marker lines are displayed behind the lines. Example: `HorizontalLines=1`.",
		values: BINARY,
	},
	{
		key: "ifCondition",
		scope: [],
		description:
			"Specifies the condition for an action to execute. Example: `ifCondition=MeasureName=1`.",
	},
	{
		key: "IfFalseAction",
		scope: [],
		description:
			"Specifies the action to execute if the condition evaluates to false. Example: `IfFalseAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "IfTrueAction",
		scope: [],
		description:
			"Specifies the action to execute if the condition evaluates to true. Example: `IfTrueAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "ImageAlpha",
		scope: ["Image"],
		description: "Sets the alpha transparency for an image. Example: `ImageAlpha=128`.",
		values: ALPHAS,
	},
	{
		key: "ImageCrop",
		scope: ["Image"],
		description:
			"Crops out and uses a defined part of the image. Example: `ImageCrop=0,0,100,100`.",
		values: IMAGE_CROP,
	},
	{ key: "ImageDivide", scope: ["Image"] },
	{
		key: "ImageFlip",
		scope: ["Image"],
		description: "Flips the image. Valid values are None, Horizontal, Vertical or Both.",
		values: FLIP,
	},
	{
		key: "ImageName",
		scope: ["Image"],
		description:
			"Sets the path for an image used in a skin. Example: `ImageName=images/background.png`.",
	},
	{
		key: "ImagePath",
		scope: ["Image"],
		description:
			"Sets the path for an image used in a skin. Example: `ImagePath=images/background.png`.",
	},
	{
		key: "ImageRotate",
		scope: ["Image"],
		description:
			"Rotates the image by the specified angle in degrees. Example: `ImageRotate=90`.",
		values: ANGLES_270,
	},
	{
		key: "ImageTint",
		scope: ["Image"],
		description: "Applies a tint to an image in a skin. Example: `ImageTint=255,0,0`.",
		values: COLORS,
	},
	{
		key: "InlinePattern",
		scope: ["String"],
		description: "Defines an InlinePattern for a skin. Example: `InlinePattern=Pattern`.",
	},
	{
		key: "InlineSetting",
		scope: ["String"],
		description: "Defines an inline setting for a skin. Example: `InlineSetting=1`.",
		values: INLINE_SETTINGS,
	},
	{
		key: "KeepOnScreen",
		scope: [],
		description: "Keeps the skin on the screen. Example: `KeepOnScreen=1`.",
		values: BINARY,
	},
	{ key: "Left", scope: [], description: "Aligns the element to the left. Example: `Left=1`." },
	{
		key: "LeftMouseDoubleClickAction",
		scope: ["shared"],
		description:
			"Defines  a LeftMouseDoubleClickAction Bang of Mouse. Example: `LeftMouseDoubleClickAction=[!CommandMeasure MeasureName Action]`.",
	},
	{ key: "LeftMouseDownAction", scope: ["shared"] },
	{
		key: "LeftMouseUpAction",
		scope: ["shared"],
		description:
			"Defines  a LeftMouseUpAction Bang of Mouse. Example: `LeftMouseUpAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "LengthShift",
		scope: [],
		description:
			"Defines the starting shift value for a control element. Example: `LengthShift=5`.",
	},
	{
		key: "LinearGradient",
		scope: [],
		description:
			"Parameters: Angle | Color ; Percentage | ... . Example: `LinearGradient=90|255,255,255;100`.",
	},
	{
		key: "LineColor",
		scope: [],
		description: "Sets the color of a line in a graph or meter. Example: `LineColor=0,0,255`.",
		values: COLORS,
	},
	{
		key: "LineCount",
		scope: [],
		description: "Number of lines in the meter. Default: 1. Example: `LineCount=5`.",
	},
	{
		key: "LineLength",
		scope: [],
		description: "Length in pixels of the line. Example: `LineLength=100`.",
	},
	{
		key: "LineStart",
		scope: [],
		description:
			"Defines the distance in pixels from the center of rotation at which the line starts. Example: `LineStart=0`.",
	},
	{
		key: "LineWidth",
		scope: [],
		description: "Width in pixels of the line when Solid is 0. Example: `LineWidth=2`.",
	},
	{
		key: "LoadOrder",
		scope: [],
		description: "Sets the load order for a skin or meter. Example: `LoadOrder=1`.",
		values: LOAD_ORDER,
	},
	{
		key: "MaskImageFlip",
		scope: ["Image"],
		description: "Flips the mask image horizontally or vertically. Example: `MaskImageFlip=1`.",
		values: FLIP,
	},
	{
		key: "MaskImageName",
		scope: ["Image"],
		description: "Defines the name of the mask image. Example: `MaskImageName=mask.png`.",
	},
	{
		key: "MaskImagePath",
		scope: ["Image"],
		description: "Sets the path for the mask image. Example: `MaskImagePath=images/mask.png`.",
	},
	{
		key: "MaskImageRotate",
		scope: ["Image"],
		description:
			"Rotates the mask image by the specified angle. Example: `MaskImageRotate=45`.",
		values: ANGLES_270,
	},
	{
		key: "Measure",
		scope: [],
		description: "Defines the measure that the meter will use. Example: `Measure=CPU`.",
		values: MEASURE_TYPES,
	},
	{
		key: "MeasureName",
		scope: ["shared"],
		description: "Sets the name for a measure. Example: `MeasureName=CPUUsage`.",
	},
	{
		key: "Meter",
		scope: [],
		description: "Defines the type of meter. Example: `Meter=String`.",
		values: METER_TYPES,
	},
	{
		key: "MeterStyle",
		scope: ["shared"],
		description: "Defines the style for a meter. Example: `MeterStyle=Default`.",
	},
	{
		key: "MiddleMouseDoubleClickAction",
		scope: ["shared"],
		description:
			"Defines  a MiddleMouseDoubleClickAction Bang of Mouse. Example: `MiddleMouseDoubleClickAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "MiddleMouseDownAction",
		scope: ["shared"],
		description:
			"Defines a MiddleMouseDownAction bang. Example: `MiddleMouseDownAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "MiddleMouseUpAction",
		scope: ["shared"],
		description:
			"Defines a MiddleMouseUpAction bang. Example: `MiddleMouseUpAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "MouseActionCursor",
		scope: ["shared"],
		description:
			"Sets the cursor style when a mouse action is triggered. Example: `MouseActionCursor=1`.",
		values: BINARY,
	},
	{
		key: "MouseActionCursorName",
		scope: ["shared"],
		description:
			"Sets the name of the cursor for mouse actions. Example: `MouseActionCursorName=Pointer`.",
		values: CURSORS,
	},
	{
		key: "MouseLeaveAction",
		scope: ["shared"],
		description:
			"Defines  a MouseLeaveAction Bang of Mouse. Example: `MouseLeaveAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "MouseOverAction",
		scope: ["shared"],
		description:
			"Defines  a MouseOverAction Bang of Mouse. Example: `MouseOverAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "MouseScrollDownAction",
		scope: ["shared"],
		description:
			"Defines  a MouseScrollDownAction Bang of Mouse. Example: `MouseScrollDownAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "MouseScrollLeftAction",
		scope: ["shared"],
		description:
			"Defines  a MouseScrollLeftAction Bang of Mouse. Example: `MouseScrollLeftAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "MouseScrollRightAction",
		scope: ["shared"],
		description:
			"Defines  a MouseScrollRightAction Bang of Mouse. Example: `MouseScrollRightAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "MouseScrollUpAction",
		scope: ["shared"],
		description:
			"Defines  a MouseScrollUpAction Bang of Mouse. Example: `MouseScrollUpAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "NumOfDecimals",
		scope: ["String"],
		description:
			"Number of decimals to display with numerical measure values. Example: `NumOfDecimals=2`.",
		values: DECIMALS,
	},
	{ key: "Offset", scope: [], description: "Sets the offset for a meter. Example: `Offset=10`." },
	{
		key: "OffsetX",
		scope: [],
		description: "Sets the horizontal offset for an element. Example: `OffsetX=10`.",
	},
	{
		key: "OffsetY",
		scope: [],
		description: "Sets the vertical offset for an element. Example: `OffsetY=10`.",
	},
	{
		key: "OnChangeAction",
		scope: [],
		description:
			"Specifies the action to execute when a value changes. Example: `OnChangeAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "OnCloseAction",
		scope: [],
		description:
			"Action to execute when the skin is unloaded or when Rainmeter is closed. Example: `OnCloseAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "OnFinishAction",
		scope: [],
		description:
			"Specifies the action to execute when a process finishes. Example: `OnFinishAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "OnFocusAction",
		scope: [],
		description:
			"Action to execute when the skin receives focus in Windows. Example: `OnFocusAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "OnHover",
		scope: [],
		description: "Defines the action to take on hover for a meter. Example: `OnHover=Show`.",
		values: ON_HOVER,
	},
	{
		key: "OnMatchAction",
		scope: [],
		description:
			"Specifies the action to execute when a match is detected. Example: `OnMatchAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "OnRefreshAction",
		scope: [],
		description:
			"Action to execute when the skin is loaded or refreshed. Example: `OnRefreshAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "OnUnfocusAction",
		scope: [],
		description:
			"Action to execute when the skin loses focus in Windows. Example: `OnUnfocusAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "OnUpdateAction",
		scope: ["shared"],
		description:
			"Action to execute on each Update of the skin. Example: `OnUpdateAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "OnWakeAction",
		scope: [],
		description:
			"Action to execute when Windows returns from sleep or hibernate states. Example: `OnWakeAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "Padding",
		scope: ["shared"],
		description: "Defines the Padding Attribute for meter. Example: `Padding=5`.",
	},
	{
		key: "Percentual",
		scope: ["String"],
		description:
			"If set to 1, the value of bound measures are converted to a percentage. Example: `Percentual=1`.",
		values: BINARY,
	},
	{
		key: "Plugin",
		scope: [],
		description: "Defines the plugin that the meter will use. Example: `Plugin=PluginName`.",
		values: PLUGIN_TYPES,
	},
	{
		key: "Postfix",
		scope: ["String"],
		description: "Text displayed after Text. Example: `Postfix= units`.",
	},
	{
		key: "Prefix",
		scope: ["String"],
		description: "Text displayed before Text. Example: `Prefix=Value: `.",
	},
	{
		key: "PreserveAspectRatio",
		scope: ["Image"],
		description: "Preserves the aspect ratio of an image. Example: `PreserveAspectRatio=1`.",
		values: ASPECT,
	},
	{
		key: "PrimaryColor",
		scope: [],
		description: "Sets the Colors for the histogram. Example: `PrimaryColor=255,0,0`.",
		values: COLORS,
	},
	{
		key: "PrimaryColorMatrixN",
		scope: [],
		description:
			"Applies the color matrix transformation to the primary image. Example: `PrimaryColorMatrixN=1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1`.",
	},
	{
		key: "PrimaryGreyScale",
		scope: [],
		description:
			"Applies greyscale to the primary image. If set to 1, the image is greyscaled (color desaturated). Example: `PrimaryGreyScale=1`.",
		values: BINARY,
	},
	{
		key: "PrimaryImage",
		scope: [],
		description:
			"PrimaryImage is the image used for the primary histogram. Example: `PrimaryImage=primary.png`.",
	},
	{
		key: "PrimaryImageAlpha",
		scope: [],
		description:
			"Sets the alpha transparency for the primary image. Example: `PrimaryImageAlpha=128`.",
		values: ALPHAS,
	},
	{
		key: "PrimaryImageCrop",
		scope: [],
		description:
			"Crops the primary image within the specified bounds. Example: `PrimaryImageCrop=0,0,100,100`.",
		values: IMAGE_CROP,
	},
	{
		key: "PrimaryImageFlip",
		scope: [],
		description:
			"Flips the image. Valid values are None, Horizontal, Vertical, or Both. Example: `PrimaryImageFlip=Horizontal`.",
		values: FLIP,
	},
	{
		key: "PrimaryImagePath",
		scope: [],
		description:
			"Path to the location of optional image used as the primary histogram. Example: `PrimaryImagePath=images/primary.png`.",
	},
	{
		key: "PrimaryImageRotate",
		scope: [],
		description:
			"Rotates the primary image by the specified angle. Example: `PrimaryImageRotate=90`.",
		values: ANGLES_270,
	},
	{
		key: "PrimaryImageTint",
		scope: [],
		description: "Applies a tint to the primary image. Example: `PrimaryImageTint=255,0,0`.",
		values: COLORS,
	},
	{
		key: "RadialGradient",
		scope: [],
		description:
			"Parameters: CenterX, CenterY, OffsetX, OffsetY, RadiusX, RadiusY | Color ; Percentage | ... . Example: `RadialGradient=50,50,0,0,100,100|255,0,0;50`.",
	},
	{
		key: "Rainmeter",
		scope: [],
		description: "Define Rainmeter Section in Skin. Example: `[Rainmeter]`.",
	},
	{ key: "RegExpSubstitute", scope: ["shared"], values: BINARY },
	{
		key: "RegHKey",
		scope: [],
		description:
			"Defines the registry root key for a registry action. Example: `RegHKey=HKEY_CURRENT_USER`.",
	},
	{
		key: "RegKey",
		scope: [],
		description:
			"Defines the registry key for a registry action. Example: `RegKey=Software\\MyApp`.",
	},
	{
		key: "RegValue",
		scope: [],
		description:
			"Defines the registry value for a registry action. Example: `RegValue=Setting`.",
	},
	{
		key: "Right",
		scope: [],
		description: "Aligns the element to the right. Example: `Right=1`.",
	},
	{
		key: "RightMouseDoubleClickAction",
		scope: ["shared"],
		description:
			"Defines  a RightMouseDoubleClickAction Bang of Mouse. Example: `RightMouseDoubleClickAction=[!CommandMeasure MeasureName Action]`.",
	},
	{ key: "RightMouseDownAction", scope: ["shared"] },
	{
		key: "RightMouseUpAction",
		scope: ["shared"],
		description:
			"Defines  a RightMouseUpAction Bang of Mouse. Example: `RightMouseUpAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "Rotate",
		scope: [],
		description:
			"Rotates the shape some number of positive or negative degrees of angle, either around the center of the shape (default), or optional X,Y anchor points in pixels relative to the top left of the shape. Example: `Rotate=45`.",
	},
	{
		key: "RotationAngle",
		scope: [],
		description:
			"The size of the rotation angle in radians for the line. Example: `RotationAngle=1.57`.",
	},
	{
		key: "SavePosition",
		scope: [],
		description: "Saves the position of the skin when it is moved. Example: `SavePosition=1`.",
	},
	{
		key: "Scale",
		scope: ["String"],
		description:
			"Scaling factor used for the measure values. The measure value is divided by the specified value. Example: `Scale=100`.",
		values: SCALES,
	},
	{
		key: "ScaleMargins",
		scope: ["Image"],
		description:
			"Margins of the image to exclude from scaling when Tile=0 and PreserveAspectRatio=0. Example: `ScaleMargins=10, 50, 10, 50`.",
	},
	{
		key: "ScriptFile",
		scope: [],
		description: "Specifies the script file to be executed. Example: `ScriptFile=script.lua`.",
	},
	{
		key: "SecondaryColor",
		scope: [],
		description: "Sets the Colors for the histogram. Example: `SecondaryColor=0,255,0`.",
		values: COLORS,
	},
	{
		key: "SecondaryColorMatrixN",
		scope: [],
		description:
			"Applies the color matrix transformation to the secondary image. Example: `SecondaryColorMatrixN=1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1`.",
	},
	{
		key: "SecondaryGreyScale",
		scope: [],
		description:
			"Applies greyscale to the secondary image. If set to 1, the image is greyscaled (color desaturated). Example: `SecondaryGreyScale=1`.",
		values: BINARY,
	},
	{
		key: "SecondaryImage",
		scope: [],
		description:
			"SecondaryImage is the image used for the secondary histogram. Example: `SecondaryImage=secondary.png`.",
	},
	{
		key: "SecondaryImageAlpha",
		scope: [],
		description:
			"Sets the alpha transparency for the secondary image. Example: `SecondaryImageAlpha=128`.",
		values: ALPHAS,
	},
	{
		key: "SecondaryImageCrop",
		scope: [],
		description:
			"Crops the secondary image within the specified bounds. Example: `SecondaryImageCrop=0,0,100,100`.",
		values: IMAGE_CROP,
	},
	{
		key: "SecondaryImageFlip",
		scope: [],
		description:
			"Flips the image. Valid values are None, Horizontal, Vertical, or Both. Example: `SecondaryImageFlip=Vertical`.",
		values: FLIP,
	},
	{
		key: "SecondaryImagePath",
		scope: [],
		description:
			"Path to the location of optional image used as the secondary histogram. Example: `SecondaryImagePath=images/secondary.png`.",
	},
	{
		key: "SecondaryImageRotate",
		scope: [],
		description:
			"Rotates the secondary image by the specified angle. Example: `SecondaryImageRotate=90`.",
		values: ANGLES_270,
	},
	{
		key: "SecondaryImageTint",
		scope: [],
		description:
			"Applies a tint to the secondary image. Example: `SecondaryImageTint=0,255,0`.",
		values: COLORS,
	},
	{
		key: "SelectedColor",
		scope: [],
		description:
			"A color code used to define the color and transparency of the overlay when a skin is selected. Example: `SelectedColor=255,0,0`.",
		values: COLORS,
	},
	{
		key: "Skew",
		scope: [],
		description:
			"Skews the shape in the X and/or Y axis, some number of positive or negative degrees of angle. Default: `Skew=0.0,0.0`.",
	},
	{
		key: "SkinHeight",
		scope: [],
		description:
			"This will set and constrain the skin to the fixed dimensions defined. Example: `SkinHeight=200`.",
	},
	{
		key: "SkinWidth",
		scope: [],
		description:
			"This will set and constrain the skin to the fixed dimensions defined. Example: `SkinWidth=300`.",
	},
	{
		key: "SnapEdges",
		scope: [],
		description:
			"If set to 1, the skin will snap onto screen edges and other skins when moved. Example: `SnapEdges=1`.",
		values: BINARY,
	},
	{
		key: "Solid",
		scope: [],
		description:
			"If set to 1, meter will fill the meter with LineColor from StartAngle to the current MeasureName percentage value. Example: `Solid=1`.",
		values: BINARY,
	},
	{
		key: "SolidColor",
		scope: ["shared"],
		description: "Fills a meter with a solid color. Example: `SolidColor=255,0,0,128`.",
		values: COLORS,
	},
	{ key: "SolidColor1", scope: ["shared"], values: COLORS },
	{ key: "SolidColor2", scope: ["shared"], values: COLORS },
	{
		key: "StartAngle",
		scope: [],
		description: "The starting angle in radians for the line. Example: `StartAngle=0`.",
	},
	{
		key: "StartHidden",
		scope: [],
		description: "If set to 1, the skin will start hidden. Example: `StartHidden=1`.",
		values: BINARY,
	},
	{
		key: "StartShift",
		scope: [],
		description:
			"Defines the starting shift value for a control element. Example: `StartShift=0`.",
	},
	{
		key: "StringAlign",
		scope: ["String"],
		description: "Aligns the text within a string meter. Example: `StringAlign=Center`.",
		values: STRING_ALIGN,
	},
	{
		key: "StringCase",
		scope: ["String"],
		description:
			"Converts the string to a case. Valid values are None, Upper, Lower, and Proper. Example: `StringCase=Upper`.",
		values: STRING_CASE,
	},
	{
		key: "StringEffect",
		scope: ["String"],
		description:
			"Effect applied to a string. Valid values are None, Shadow, and Border. Example: `StringEffect=Shadow`.",
		values: STRING_EFFECT,
	},
	{
		key: "StringStyle",
		scope: ["String"],
		description:
			"Style of the string. Valid values are Normal, Bold, Italic, and BoldItalic. Example: `StringStyle=Bold`.",
		values: STRING_STYLE,
	},
	{
		key: "StrokeDashCap",
		scope: [],
		description:
			"Defines the shape of a cap used at the start and end of each dash in the drawing stroke defined by the StrokeDashes modifier. Example: `StrokeDashCap=Round`.",
	},
	{
		key: "StrokeDashes",
		scope: [],
		description:
			"Defines a repeating dash or dot pattern for the shape's drawing stroke. Example: `StrokeDashes=5,2`.",
	},
	{
		key: "StrokeDashOffset",
		scope: [],
		description:
			"Defines an offset where the first dash will start relative to the start of the shape. Example: `StrokeDashOffset=0.5`.",
	},
	{
		key: "StrokeEndCap",
		scope: [],
		description:
			"Defines the shape of a cap used at the end of the drawing stroke on an open shape. Example: `StrokeEndCap=Square`.",
	},
	{
		key: "StrokeLineJoin",
		scope: [],
		description:
			"Defines the type of join used on angled connections of drawing stroke segments in a shape or path. Example: `StrokeLineJoin=Miter`.",
	},
	{
		key: "StrokeStartCap",
		scope: [],
		description:
			"Defines the shape of a cap used at the start of the drawing stroke on an open shape. Example: `StrokeStartCap=Round`.",
	},
	{
		key: "StrokeWidth",
		scope: [],
		description: "Sets the stroke width for a meter. Example: `StrokeWidth=2`.",
	},
	{
		key: "Substitute",
		scope: ["shared", "String"],
		description: "Defines the Substitute Attribute for meter. Example: `Substitute=Value`.",
	},
	{
		key: "Text",
		scope: ["String"],
		description:
			"Defines the text to display in a string meter. Example: `Text=Hello, World!`.",
	},
	{
		key: "Tile",
		scope: ["String", "Image"],
		description:
			"If set to 1, the image is tiled (repeated) within the bounds defined by W and H. Example: `Tile=1`.",
		values: BINARY,
	},
	{
		key: "ToolTipHidden",
		scope: ["shared"],
		description:
			"If set to 1, all tooltips in the skin will be hidden. Example: `ToolTipHidden=1`.",
		values: BINARY,
	},
	{
		key: "ToolTipIcon",
		scope: ["shared"],
		description: "Sets the icon for a tool tip. Example: `ToolTipIcon=Info`.",
	},
	{
		key: "ToolTipText",
		scope: ["shared"],
		description: "Sets the text for a tool tip. Example: `ToolTipText=Click here`.",
	},
	{
		key: "ToolTipTitle",
		scope: ["shared"],
		description: "Sets the title of a tool tip. Example: `ToolTipTitle=Info`.",
	},
	{
		key: "ToolTipType",
		scope: ["shared"],
		description: "Defines the type of tool tip. Example: `ToolTipType=Standard`.",
	},
	{
		key: "ToolTipWidth",
		scope: ["shared"],
		description: "Sets the width of a tool tip. Example: `ToolTipWidth=200`.",
	},
	{
		key: "TrailingSpaces",
		scope: ["String"],
		description:
			"When this option is set to 1, any Text option that is enclosed in \"quotes\" will display leading and trailing spaces on the string. Example: `TrailingSpaces=1`.",
		values: BINARY,
	},
	{ key: "TransformationMatrix", scope: ["shared"] },
	{
		key: "TransformOrder",
		scope: [],
		description:
			"Allows you to change the default order in which the various Transform modifiers are applied. Default: Rotate, Scale, Skew, Offset. Example: `TransformOrder=Scale, Rotate`.",
	},
	{
		key: "TransformStroke",
		scope: [],
		description:
			"Determines how the line (stroke) width is treated when TransformationMatrix is used on the meter. Example: `TransformStroke=1`.",
		values: TRANSFORM_STROKE,
	},
	{
		key: "TransitionUpdate",
		scope: [],
		description:
			"Defines the update time in milliseconds for meter transitions. Example: `TransitionUpdate=100`.",
	},
	{
		key: "Update",
		scope: [],
		description: "Define Update in Skin. Example: `Update=1000`.",
		values: UPDATE_STEPS,
	},
	{
		key: "UpdateDivider",
		scope: ["shared"],
		description: "Sets the update interval for the skin or meter. Example: `UpdateDivider=1`.",
		values: UPDATE_STEPS,
	},
	{
		key: "UseExifOrientation",
		scope: ["Image"],
		description:
			"If set to 1, the image is rotated based on the EXIF data encoded in the image by a camera. Example: `UseExifOrientation=1`.",
		values: BINARY,
	},
	{
		key: "ValueRemainder",
		scope: [],
		description:
			"Use a remainder instead of the actual measured value. Example: `ValueRemainder=1`.",
	},
	{
		key: "Variables",
		scope: [],
		description: "Define Variables Section in Skin. Example: `[Variables]`.",
	},
	{ key: "W", scope: ["shared"], description: "Sets the width of the meter. Example: `W=300`." },
	{
		key: "WindowX",
		scope: [],
		description: "Sets the X position of the skin window. Example: `WindowX=100`.",
	},
	{
		key: "WindowY",
		scope: [],
		description: "Sets the Y position of the skin window. Example: `WindowY=200`.",
	},
	{
		key: "X",
		scope: ["shared"],
		description: "Sets the X position of the meter on the screen. Example: `X=100`.",
	},
	{
		key: "X1MouseDoubleClickAction",
		scope: ["shared"],
		description:
			"Defines  a X1MouseDoubleClickAction Bang of Mouse. Example: `X1MouseDoubleClickAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "X1MouseDownAction",
		scope: ["shared"],
		description:
			"Defines  a X1MouseDownAction Bang of Mouse. Example: `X1MouseDownAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "X1MouseUpAction",
		scope: ["shared"],
		description:
			"Defines  a X1MouseUpAction Bang of Mouse. Example: `X1MouseUpAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "X2MouseDoubleClickAction",
		scope: ["shared"],
		description:
			"Defines  a X2MouseDoubleClickAction Bang of Mouse. Example: `X2MouseDoubleClickAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "X2MouseDownAction",
		scope: ["shared"],
		description:
			"Defines  a X2MouseDownAction Bang of Mouse. Example: `X2MouseDownAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "X2MouseUpAction",
		scope: ["shared"],
		description:
			"Defines  a X2MouseUpAction Bang of Mouse. Example: `X2MouseUpAction=[!CommandMeasure MeasureName Action]`.",
	},
	{
		key: "XOR",
		scope: [],
		description: "Defines the XOR Attribute for shape meter. Example: `XOR=1`.",
	},
	{
		key: "Y",
		scope: ["shared"],
		description: "Sets the Y position of the meter on the screen. Example: `Y=200`.",
	},
];

/** Descriptions of the sections with a fixed meaning. */
export const SECTION_DESCRIPTIONS: Readonly<Record<string, string>> = {
	"rainmeter":
		"The main section of a Rainmeter skin. Defines general settings for the skin, such as `Update` and `BackgroundMode`.",
	"variables":
		"Defines reusable variables for the skin. Variables can store values to reduce repetition and improve maintainability.",
};

const byKey = new Map(OPTIONS.map((option) => [option.key.toLowerCase(), option]));

/**
 * Finds an option by key, ignoring case and a trailing number (`Shape2`, `MeasureName3`).
 *
 * @param key Key as written in the skin.
 * @returns The option, or `undefined` when it is unknown.
 */
export function findOption(key: string): OptionInfo | undefined {
	const lower = key.trim().toLowerCase();
	return byKey.get(lower) ?? byKey.get(lower.replace(/\d+$/, ""));
}

/**
 * Lists the keys that a meter of a given type accepts.
 *
 * @param meterType Meter type, such as `String` or `Image`.
 * @returns Valid keys, or `undefined` when the type is not validated.
 */
export function validKeysFor(meterType: string): ReadonlySet<string> | undefined {
	const type = OPTIONS.find((option) =>
		option.scope.some((scope) => scope.toLowerCase() === meterType.toLowerCase())
	);
	if (!type) {
		return undefined;
	}
	const keys = new Set<string>();
	for (const option of OPTIONS) {
		if (
			option.scope.includes("shared")
			|| option.scope.some((scope) => scope.toLowerCase() === meterType.toLowerCase())
		) {
			keys.add(option.key.toLowerCase());
		}
	}
	return keys;
}

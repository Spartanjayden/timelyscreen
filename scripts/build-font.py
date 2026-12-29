"""Cuts app/archivo.woff2 from the npm package: basic letters and punctuation, weights 400 to 900. Same shapes, about
half the size, so the homepage headline shows sooner. Anything else, such as é, still comes from the full font through
globals.css. Needs `pip install fonttools brotli`. Archivo is under the SIL Open Font License, which allows this."""
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

font = instancer.instantiateVariableFont(TTFont('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'), {'wght': (400, 900)})
options = subset.Options(layout_features=['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'tnum'], flavor='woff2')
cut = subset.Subsetter(options)
cut.populate(unicodes=[*range(0x20, 0x7F), 0xA0, 0xA3, 0xA9, 0xB7, 0xD7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x20AC, 0x2192])
cut.subset(font)
font.flavor = 'woff2'
font.save('app/archivo.woff2')

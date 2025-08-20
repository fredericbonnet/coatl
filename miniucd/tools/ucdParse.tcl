set version "13.0.0"
set ucdroot "./ucd$version" 
set ucdxmlroot "./ucdxml$version" 
set datafile "./coatlUcd$version.data"

# Load pre-converted property types.
source coatlUcd_propertyTypes.tcl

#
# Parse PropertyValueAliases.txt and generate values for enumerated properties.
#

set f [open ${ucdroot}/PropertyValueAliases.txt]
fconfigure $f -buffering line
while {![eof $f]} {
    set line [gets $f]
    
    # Trailing comment.
    unset -nocomplain comment
    regexp {([^#]*)#(.*)} $line all line comment

    set line [string trim $line]

    # Skip blank lines.
    if {$line eq ""} continue

    # Semicolon-separated list.
    set split [split $line ";"]
    
    # First one is property name.
    set property [string trim [lindex $split 0]]
    
    # Skip unknown & non-enum properties.
    if {![dict exists $properties $property] || [dict get $properties $property type] ne "enum"} continue
    
    if {$property eq "gc" && [info exists comment]} {
        # Special case: don't define OR-ed General Category values (e.g. 
        # L/Letter = Ll | Lm | Lo | Lt | Lu).
        continue
    }
    
    # Remainder are value aliases.
    set aliases [list]
    foreach alias [lreplace $split 0 0] {
        set alias [string trim $alias]
        if {$alias ni $aliases} {
            lappend aliases $alias
        }
    }
    if {[dict exists $properties $property values]} {
        set values [dict get $properties $property values]
    } else {
        set values [list]
    }
    lappend values $aliases
    dict set properties $property values $values
}
close $f

#
# Parse XML database and generate property values.
#

puts "Parsing..."
puts -nonewline "  Parsing XML..."; flush stdout
# Parse the grouped XML database as it is much faster & less memory intensive 
# than the flat version.
package require tdom
set f [open ${ucdxmlroot}/ucd.all.grouped.xml]
dom parse -channel $f ucd
close $f
puts " Done"
$ucd selectNodesNamespaces {ucd "http://www.unicode.org/ns/2003/ucd/1.0"}

puts "Building data..."
array set propertyValues {}
array set lastValue {}
set lastCp 0
# Iterate over groups then over their child nodes.
set groups [$ucd selectNodes {//ucd:group}]
set nbgroups [llength $groups]
set igroup 0
set dots 0
foreach group $groups {
    puts -nonewline "  Group [incr igroup]/$nbgroups"

    # Get group property values.
    set groupAttributes [dict create]
    foreach property [$group attributes] {
        if {[dict exists $properties $property] && [dict get $properties $property type] ni {deprecated name}} {
            dict set groupAttributes $property [$group @$property]
        }
    }

    foreach child [$group childNodes] {
        # Get property values by merging child & group properties.
        set attributes $groupAttributes
        foreach property [$child attributes] {
            if {[dict exists $properties $property] && [dict get $properties $property type] ni {deprecated name}} {
                dict set attributes $property [$child @$property]
            }
        }
        
        # Build value ranges.
        dict for {property value} $attributes {
            # Get first codepoint in range.
            if {[$child hasAttribute cp]} {
                set cp 0x[$child @cp]
                set lastCp $cp
            } else {
                set cp 0x[$child @first-cp]
                set lastCp 0x[$child @last-cp]
            }

            # Type-specific value handling.
            switch [dict get $properties $property type] {
                cp {
                    # Single-codepoint property.
                    if {$value eq "" || $value eq "#"} {
                        # Empty or hash map to zero.
                        set value 0
                    } else {
                        # Use offset.
                        set value 0x$value
                        incr value -$cp
                    }
                }
                mcp {
                    # Multiple-codepoint property.
                    if {$value eq "" || $value eq "#"} {
                        # Empty or hash map to zero.
                        set value 0
                    } elseif {[llength $value] == 1} {
                        # Use offset.
                        set value 0x[lindex $value 0]
                        incr value -$cp
                    } else {
                        # Use list of codepoints.
                        set lv [list]
                        foreach v $value {
                            lappend lv 0x$v
                        }
                        set value $lv
                    }
                }
            }
            
            # If value changed, this marks the beginning of a new range.
            # Assume the XML database always use the abbreviated name, i.e. the 
            # second field in the PropertyValueAliases.txt file, so that we can
            # safely compare values.
            if {![info exists lastValue($property)] || $lastValue($property) ne $value} {
                lappend propertyValues($property) $cp $value
                set lastValue($property) $value
            }

            incr dots
            if {$dots%100 == 0} {
                puts -nonewline "."; flush stdout
            }
        }
    }

    puts ""
}
puts "Done parsing"

#
# Save property values
#

puts -nonewline "Saving data..."; flush stdout
set data [open $datafile w]
puts $data "array set propertyValues {"
foreach {key value} [array get propertyValues] {
    puts $data "\t${key} [list $value]"
}	
puts $data "}"
puts $data "set lastCp $lastCp"
close $data
puts " Done"

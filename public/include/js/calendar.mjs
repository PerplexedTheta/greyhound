const Calendar = class {
    constructor(config) {
        this.api = config.api;
        this.date = new Date;
        this.jQuery = config.jquery;

        this.dateMap = {
            1: '1ˢᵗ',
            2: '2ⁿᵈ',
            3: '3ʳᵈ',
            4: '4ᵗʰ',
            5: '5ᵗʰ',
            6: '6ᵗʰ',
            7: '7ᵗʰ',
            8: '8ᵗʰ',
            9: '9ᵗʰ',
            10: '10ᵗʰ',
            11: '11ᵗʰ',
            12: '12ᵗʰ',
            13: '13ᵗʰ',
            14: '14ᵗʰ',
            15: '15ᵗʰ',
            16: '16ᵗʰ',
            17: '17ᵗʰ',
            18: '18ᵗʰ',
            19: '19ᵗʰ',
            20: '20ᵗʰ',
            21: '21ˢᵗ',
            22: '22ⁿᵈ',
            23: '23ʳᵈ',
            24: '24ᵗʰ',
            25: '25ᵗʰ',
            26: '26ᵗʰ',
            27: '27ᵗʰ',
            28: '28ᵗʰ',
            29: '29ᵗʰ',
            30: '30ᵗʰ',
            31: '31ˢᵗ',
        }
        this.dayMap = {
            0: 'Sunday',
            1: 'Monday',
            2: 'Tuesday',
            3: 'Wednesday',
            4: 'Thursday',
            5: 'Friday',
            6: 'Saturday',
        };
        this.monthMap = {
            0: 'January',
            1: 'February',
            2: 'March',
            3: 'April',
            4: 'May',
            5: 'June',
            6: 'July',
            7: 'August',
            8: 'September',
            9: 'October',
            10: 'November',
            11: 'December',
        };

        this.quoteMap = [
            "\"I will take my fist And I will bring it down\" – Bob\'s Casino",
        ];
    };

    init = (() => {
        return this.buildAll();
    });

    generateDOM = ((idx, scope, event, selector) => {
        this.loadDOM(idx, scope, selector);

        if (event.SUMMARY === undefined || event.DTSTART === undefined || event.DTEND === undefined)
            return;

        const dtStart = new Date(event.DTSTART);
        const dtEnd = new Date(event.DTEND);

        // start date & time
        let dtStartStr;
        let tmStartStr;
        let tmDurationStr;

        // is it today?
        if (
            dtStart.getFullYear() === this.date.getFullYear() &&
            dtStart.getMonth() === this.date.getMonth() &&
            dtStart.getDate() === this.date.getDate()
        ) {
            dtStartStr = 'Today';
        } else {
            dtStartStr =
                this.dayMap[dtStart.getDay()].substring(0, 3) +
                ', ' +
                this.dateMap[dtStart.getDate()] +
                ' ' +
                this.monthMap[dtStart.getMonth()].substring(0, 3);
        }

        // add year if its not this one
        if (
            this.date.getFullYear() !== dtStart.getFullYear()
        ) {
            dtStartStr = dtStartStr + ' ' + dtStart.getFullYear();
        }

        // when does it start?
        if (!event.allday && event.hours !== '24.00') {
            tmStartStr =
            this.format(dtStart.getHours()) +
            ':' +
            this.format(dtStart.getMinutes());
        }

        // calculate duration from decimal
        let tmDuration = new Date(0,0);
        if (event.hours) {
            tmDuration.setMinutes(+Math.round(event.hours * 60));
        }

        if (event.allday || event.hours === '24.00') {
            tmDurationStr = 'all day';
        } else if (tmDuration.getHours() < 1) {
            tmDurationStr =
                tmDuration.getMinutes() +
                '\"';
        } else {
            tmDurationStr =
                tmDuration.getHours() +
                'h' +
                tmDuration.getMinutes() +
                '\"';
        }

        // build a date string
        let dt;
        if (dtStartStr !== undefined)
            dt = dtStartStr;
        if (tmStartStr !== undefined)
            dt = dt + ' at ' + tmStartStr;
        if (tmDurationStr !== undefined)
            dt = dt + ', lasting ' + tmDurationStr;

        // compile the lot
        if (event.SUMMARY !== undefined)
            this.jQuery('div[data-idx="' + idx + '"][data-scope="' + scope + '"]').find('h2.summary').first()
            .html('<i><\/i>' + event.SUMMARY);

        if (dt !== undefined)
            this.jQuery('div[data-idx="' + idx + '"][data-scope="' + scope + '"]').find('h3.time').first()
            .html('<i><\/i>' + dt);

        if (event.LOCATION !== undefined)
            this.jQuery('div[data-idx="' + idx + '"][data-scope="' + scope + '"]').find('h4.loc').first()
            .html('<i><\/i>' + event.LOCATION);

        if (event.DESCRIPTION !== undefined)
            this.jQuery('div[data-idx="' + idx + '"][data-scope="' + scope + '"]').find('p').first()
            .text(event.DESCRIPTION);

        return;
    });

    loadDOM = ((idx, scope, selector = undefined) => {
        if (selector === '' || selector === undefined)
            return;

        return this.jQuery(selector).find('div.entries').first()
        .append('<div class=\"entry\" data-idx=\"' + idx + '\" data-scope=\"' + scope + '\"><h2 class=\"summary\"><\/h2><h3 class=\"time\"><\/h3><h4 class=\"loc\"><\/h4><p><\/p><\/div>');
    });

    resetDOM = (selector => {
        if (selector === '' || selector === undefined)
            return;

        return this.jQuery(selector).find('div.entries').first()
        .text('');
    });

    buildAll = (async () => {
        this.update()
        .then(() => { // firstly, do summary
            return this.buildSummary();
        })
        .then(() => { // nextly, fetch weather
            return this.buildWeather();
        })
        .then(() => { // nextly, build today
            return this.buildToday();
        })
        .then(() => { // nextly, build this week
            return this.buildThisWeek();
        })
        .then(() => { // nextly, build next week
            return this.buildNextWeek();
        })
        .then(() => { // nextly, build quote
            return this.buildQuote();
        })
        .then(() => {
            return jQuery('#loading').hide();
        })
        .catch(error => {
            console.error(error);
        });
    });

    buildNextWeek = (async () => {
        let today = new Date;
        let thisMonday = new Date(
            today.setDate(
                today.getDate() - today.getDay() + (today.getDay() == 0 ? -6 : 1)
            )
        );
        let nextSunday = new Date(+today + 604800000);
        let subsequentSunday = new Date(+nextSunday + 604800000);

        thisMonday = this.isoString(thisMonday);
        nextSunday = this.isoString(nextSunday);
        subsequentSunday = this.isoString(subsequentSunday);

        return this.api.getEvents(nextSunday, subsequentSunday)
        .then(data => {
            if (JSON.stringify(data) === '{}')
                return;

            this.resetDOM('div#nextweek-col');

            for (const [idx, year] of Object.entries(data)) {
                for (const [idx, month] of Object.entries(year)) {
                    for (const [idx, day] of Object.entries(month)) {
                        for (const [idx, event] of Object.entries(day)) {
                            this.generateDOM(event.DTSTART + '_' + event.UID, 'nextweek', event, 'div#nextweek-col');
                        }
                    }
                }
            }

            return;
        })
        .catch(error => {
            console.error(error);
        });
    });

    buildQuote = (async () => {
        return this.jQuery('#quote')
        .text(this.quoteMap[Math.floor(Math.random() * this.quoteMap.length)]);
    });

    buildSummary = (async () => {
        this.jQuery('#date-row').find('.date').first()
        .text(this.date.getDate());
        this.jQuery('#date-row').find('.month').first()
        .text(this.monthMap[this.date.getMonth()]);
        this.jQuery('#date-row').find('.dow').first()
        .text(this.dayMap[this.date.getDay()]);

        return;
    });

    buildThisWeek = (async () => {
        let today = new Date;
        let thisMonday = new Date(
            today.setDate(
                today.getDate() - today.getDay() + (today.getDay() == 0 ? -6 : 1)
            )
        );
        let nextSunday = new Date(+today + 604800000);
        let subsequentSunday = new Date(+nextSunday + 604800000);

        thisMonday = this.isoString(thisMonday);
        nextSunday = this.isoString(nextSunday);
        subsequentSunday = this.isoString(subsequentSunday);

        return this.api.getEvents(thisMonday, nextSunday)
        .then(data => {
            if (JSON.stringify(data) === '{}')
                return;

            this.resetDOM('div#thisweek-col');

            for (const [idx, year] of Object.entries(data)) {
                for (const [idx, month] of Object.entries(year)) {
                    for (const [idx, day] of Object.entries(month)) {
                        for (const [idx, event] of Object.entries(day)) {
                            this.generateDOM(event.DTSTART + '_' + event.UID, 'thisweek', event, 'div#thisweek-col');
                        }
                    }
                }
            }

            return;
        })
        .catch(error => {
            console.error(error);
        });
    });

    buildToday = (async () => {
        let today = this.isoString(new Date);
        let tomorrow = this.isoString(new Date(+new Date + 86400000));

        return this.api.getEvents(today, tomorrow)
        .then(data => {
            if (JSON.stringify(data) === '{}')
                return;

            this.resetDOM('div#today-row');

            for (const [idx, year] of Object.entries(data)) {
                for (const [idx, month] of Object.entries(year)) {
                    for (const [idx, day] of Object.entries(month)) {
                        for (const [idx, event] of Object.entries(day)) {
                            this.generateDOM(event.DTSTART + '_' + event.UID, 'today', event, 'div#today-row');
                        }
                    }
                }
            }

            return;
        })
        .catch(error => {
            console.error(error);
        });
    });

    buildWeather = (async () => {
        return;
    });

    format = (input => {
        if (input < 10) input = "0" + input;

        return input;
    });

    isoString = ((date, time = undefined) => {
        let dt = date;

        dt =
            date.getFullYear() +
            '' +
            this.format((date.getMonth() + 1)) +
            '' +
            this.format(date.getDate());

        if (time !== undefined)
            dt = dt + 'T' + time + 'Z';

        return dt;
    });

    update = (async () => {
        this.date = await new Date;

        return;
    });
};

export default Calendar;

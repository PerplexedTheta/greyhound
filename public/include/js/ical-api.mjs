const API = class {
    constructor(config) {
        this.jQuery = config.jquery;
    };

    init = (() => {
        return;
    });

    getCalendars = (() => {
        return this.jQuery.get('/api/v1/ical/calendars');
    });

    getEvents = ((start = '', end = '') => {
        const params = new URLSearchParams({
            start: start,
            end: end,
        }).toString();

        return this.jQuery.get('/api/v1/ical/events?' + params);
    });

    getTodos = (() => {
        return this.jQuery.get('/api/v1/ical/todos');
    });
};

export default API;

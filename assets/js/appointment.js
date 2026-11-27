(function() {
    'use strict';
    var API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:5000/api/public-appointment/' : 'https://himsapi.thesileo.com/api/public-appointment/';
    var hospitalId = 4,
        $ = function(s) {
            return document.querySelector(s)
        };
    var form = $('#appointmentForm'),
        dept = $('#ap-department'),
        doctor = $('#ap-doctor'),
        note = $('#ap-note'),
        submit = $('#ap-submit');

    function today() {
        var d = new Date();
        return d.toISOString().slice(0, 10)
    }
    $('#ap-date').min = today();

    function setNote(text, ok) {
        note.textContent = text;
        note.classList.toggle('is-error', !ok)
    }

    function fill(select, items, placeholder) {
        select.innerHTML = '<option value="">' + placeholder + '</option>';
        items.forEach(function(item) {
            var o = document.createElement('option');
            o.value = item.id;
            o.textContent = item.name + (item.fees ? ' · ₹' + item.fees : '');
            select.appendChild(o)
        });
    }

    function api(path, opts) {
        return fetch(API + path, Object.assign({
            headers: {
                Accept: 'application/json'
            }
        }, opts || {})).then(function(r) {
            return r.json().then(function(b) {
                if (!r.ok || b.status === false) throw new Error(b.message || 'Unable to load appointment data.');
                return b.data
            }, function() {
                throw new Error('Unable to load appointment data.')
            })
        })
    }
    api('departments?hospitalId=' + hospitalId).then(function(data) {
        fill(dept, data, 'Select department')
    }).catch(function(e) {
        dept.innerHTML = '<option value="">Departments unavailable</option>';
        setNote(e.message, false)
    });
    dept.addEventListener('change', function() {
        doctor.disabled = true;
        fill(doctor, [], 'Loading doctors…');
        if (!dept.value) {
            fill(doctor, [], 'Select department first');
            return
        }
        api('doctors?hospitalId=' + hospitalId + '&departmentId=' + encodeURIComponent(dept.value)).then(function(data) {
            fill(doctor, data, 'Select doctor');
            doctor.disabled = !data.length
        }).catch(function(e) {
            fill(doctor, [], 'Doctors unavailable');
            setNote(e.message, false)
        })
    });
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        setNote('', true);
        if (!form.checkValidity()) {
            form.reportValidity();
            return
        }
        submit.disabled = true;
        setNote('Submitting appointment request…', true);
        var fd = new FormData(form),
            payload = {
                name: fd.get('name').trim(),
                phone: fd.get('phone').trim(),
                email: (fd.get('email') || '').trim() || null,
                gender: fd.get('gender'),
                age_year: Number(fd.get('age_year')),
                appointment_date: fd.get('appointment_date'),
                department_id: Number(fd.get('department_id')),
                doctor_id: Number(fd.get('doctor_id')),
                message: (fd.get('message') || '').trim() || null,
                hospital_id: hospitalId
            };
        api('book', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },
            body: JSON.stringify(payload)
        }).then(function(data) {
            setNote('Appointment requested successfully. Reference: ' + (data.appointment_no || data.opd_id || 'received'), true);
            form.reset();
            doctor.disabled = true;
            fill(doctor, [], 'Select department first');
            $('#ap-date').min = today()
        }).catch(function(e) {
            setNote(e.message, false)
        }).finally(function() {
            submit.disabled = false
        })
    });
})();
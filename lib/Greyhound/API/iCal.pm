#   This file is part of greyhound
#
#   Copyright 2025 Chaos Theory
#
#   Licensed under the Apache License, Version 2.0 (the "License");
#   you may not use this file except in compliance with the License.
#   You may obtain a copy of the License at
#
#       http://www.apache.org/licenses/LICENSE-2.0
#
#   Unless required by applicable law or agreed to in writing, software
#   distributed under the License is distributed on an "AS IS" BASIS,
#   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
#   See the License for the specific language governing permissions and
#   limitations under the License.
package Greyhound::API::iCal;

use strict;
use warnings;

use Date::Parse;
use DateTime;
use HTTP::Request;
use iCal::Parser;
use JSON;
use LWP::UserAgent;
use Mojo::Base 'Mojolicious::Controller', -signatures;

use Greyhound::Env::Config;

sub calendars {
    my ($app)        = @_;
    my ($controller) = $app->openapi->valid_input or return;
    my $json         = $controller->req->json;

    my $config  = Greyhound::Env::Config->new;
    my $baseurl = $config->{ical}->{url};

    my $ical = _get_ical($baseurl);

    return $controller->render(
        status  => 500,
        openapi => {
            errors => [
                {
                    message => 'Internal Server Error.',
                    path    => '/',
                }
            ],
        },
    ) unless $ical;

    my $calendar = $ical->calendar->{cals};

    return $controller->render(
        openapi => $calendar,
    );
}

sub events {
    my ($app)        = @_;
    my ($controller) = $app->openapi->valid_input or return;
    my $json         = $controller->req->json;

    my $config  = Greyhound::Env::Config->new;
    my $baseurl = $config->{ical}->{url};

    my $start = $controller->param('start');
    my $end   = $controller->param('end');

    my $ical = _get_ical( $baseurl, $start, $end );

    return $controller->render(
        status  => 500,
        openapi => {
            errors => [
                {
                    message => 'Internal Server Error.',
                    path    => '/',
                }
            ],
        },
    ) unless $ical;

    my $events = $ical->calendar->{events};

    return $controller->render(
        openapi => $events,
    );
}

sub todos {
    my ($app)        = @_;
    my ($controller) = $app->openapi->valid_input or return;
    my $json         = $controller->req->json;

    my $config  = Greyhound::Env::Config->new;
    my $baseurl = $config->{ical}->{url};

    my $ical = _get_ical($baseurl);

    return $controller->render(
        status  => 500,
        openapi => {
            errors => [
                {
                    message => 'Internal Server Error.',
                    path    => '/',
                }
            ],
        },
    ) unless $ical;

    my $todos = $ical->calendar->{todos};

    return $controller->render(
        openapi => $todos,
    );
}

sub _get_ical {
    my ( $url, $start_str, $end_str ) = @_;
    my $dtStart = DateTime->from_epoch(epoch => str2time($start_str));
    my $dtEnd   = DateTime->from_epoch(epoch => str2time($end_str));
    my $ical    = iCal::Parser->new(start => $dtStart, end => $dtEnd);

    return
        unless $ical;

    my $request = HTTP::Request->new( 'GET', $url );
    my $ua      = LWP::UserAgent->new;

    $request->header( 'User-Agent' => 'perl/"$^V' );

    my $response = $ua->request($request);

    return
        unless $response->{_rc} == 200;

    $ical->parse_strings( $response->{_content} );

    return $ical;
}

1;
